/**
 * DMC:    FTT-30-10-50-400A
 * Título: Comercial › Funil › Agendar ou remarcar visita, briefing e apresentação
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { CalendarPlus } from 'lucide-react';
import { Botao, Campo } from '@/components/ui';
import { textoDoCampo } from '@/lib/formulario';
import { data, horarioDaLoja } from '@/lib/formato';
import { agendar, emDias } from '../../00-base/acoes-agenda';
import { compromissoAtual, responsavelDaEtapa, ROTULO_COMPROMISSO } from '../../00-base/etapas';
import { linkGoogleAgenda } from '../../00-base/google-agenda';
import type { Negocio, Profissional, ResponsaveisEtapa, TipoCompromisso } from '../../00-base/schemas';
import { clienteDe, lerEstado, useComercial } from '../../00-base/store';
import { Dialogo } from './Dialogo';

const LOCAIS = ['Showroom', 'Na obra', 'Online'] as const;

interface Props {
  readonly negocio: Negocio;
  readonly tipo: TipoCompromisso;
  readonly nomeCliente: string;
  readonly autor: string;
  readonly aoFechar: () => void;
}

interface Iniciais { readonly dia: string; readonly hora: string; readonly local: string; readonly responsavel: string; readonly observacao: string }

/** "Visita à loja agendada", "Briefing agendado". */
export const ROTULO_AGENDADO: Readonly<Record<TipoCompromisso, string>> = {
  visita: 'Visita à loja agendada', briefing: 'Briefing agendado', apresentacao: 'Apresentação do projeto agendada',
};

/** Quem conduz por padrão: no briefing, a projetista do negócio (ou a primeira ativa); nas outras, o dono da etapa. */
function responsavelPadrao(n: Negocio, tipo: TipoCompromisso, responsaveis: ResponsaveisEtapa, profissionais: readonly Profissional[]): string {
  if (tipo === 'briefing') return n.projetista || profissionais.find((p) => p.ativo && p.tipo === 'projetista')?.nome || n.vendedora;
  return responsavelDaEtapa({ ...n, etapa: tipo }, responsaveis).nome || n.vendedora;
}

/** Valores do formulário: os do compromisso atual (remarcar) ou os padrões da etapa. */
function iniciais(n: Negocio, tipo: TipoCompromisso, responsaveis: ResponsaveisEtapa, profissionais: readonly Profissional[]): Iniciais {
  const c = compromissoAtual(n, tipo);
  const aberto = c !== undefined && c.status !== 'realizado' && c.status !== 'cancelado';
  const padrao: Iniciais = { dia: emDias(1), hora: '10:00', local: tipo === 'briefing' ? 'Na obra' : 'Showroom', responsavel: responsavelPadrao(n, tipo, responsaveis, profissionais), observacao: '' };
  if (!aberto || c.inicio === '') return padrao;
  return { dia: c.inicio.slice(0, 10), hora: c.inicio.slice(11, 16), local: c.local || padrao.local, responsavel: c.responsavel || padrao.responsavel, observacao: c.observacao };
}

function Feito({ negocio, tipo, nomeCliente, aoFechar }: Omit<Props, 'autor'>) {
  const c = compromissoAtual(lerEstado().negocios.find((n) => n.id === negocio.id) ?? negocio, tipo);
  const link = c ? linkGoogleAgenda(c, `${ROTULO_COMPROMISSO[tipo]}: ${nomeCliente}`, `${negocio.titulo}. Responsável: ${c.responsavel}.`) : '';
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p>{ROTULO_AGENDADO[tipo]}{c?.inicio ? ` para ${data(c.inicio)} às ${c.inicio.slice(11, 16)}` : ''}. O card já está na etapa certa.</p>
      <div className="flex flex-wrap justify-end gap-2">
        {link ? <a href={link} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-2xl border border-borda/70 px-4 font-medium whitespace-nowrap hover:bg-primaria-suave"><CalendarPlus size={16} aria-hidden /> Adicionar ao Google Agenda</a> : null}
        <Botao onClick={aoFechar}>Pronto</Botao>
      </div>
    </div>
  );
}

const ENCERRADOS: ReadonlySet<string> = new Set(['realizado', 'cancelado', 'nao_compareceu']);
const HORA_MS = 3_600_000;

/** Outro compromisso aberto da mesma pessoa que se sobrepõe ao horário escolhido. */
function conflito(negocioId: string, tipo: TipoCompromisso, inicio: string, responsavel: string): string {
  const ini = Date.parse(inicio);
  const { negocios, clientes } = lerEstado();
  const choques = negocios.flatMap((n) => n.compromissos
    .filter((c) => c.inicio !== '' && c.responsavel === responsavel && !ENCERRADOS.has(c.status) && !(n.id === negocioId && c.tipo === tipo))
    .filter((c) => { const outro = Date.parse(c.inicio); return ini < outro + c.duracaoMin * 60_000 && outro < ini + HORA_MS; })
    .map((c) => ({ c, cliente: clienteDe(clientes, n.clienteId)?.nome ?? n.titulo })));
  const primeiro = choques[0];
  if (!primeiro) return '';
  return `${responsavel} já tem ${ROTULO_COMPROMISSO[primeiro.c.tipo].toLowerCase()} com ${primeiro.cliente} em ${data(primeiro.c.inicio)} às ${primeiro.c.inicio.slice(11, 16)}.`;
}

export function DialogoAgendar(props: Props) {
  const { negocio, tipo, autor, aoFechar } = props;
  const { profissionais, config } = useComercial();
  const [feito, setFeito] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  // Decidido ao abrir: depois de agendar, o título não vira "Remarcar".
  const [remarcar] = useState(() => { const c = compromissoAtual(negocio, tipo); return c !== undefined && c.inicio !== '' && c.status !== 'realizado'; });
  const v = iniciais(negocio, tipo, config.responsaveis, profissionais);
  const ativos = profissionais.filter((p) => p.ativo && (p.tipo === 'vendedora' || p.tipo === 'projetista'));
  const nomes = [...new Set([...(tipo === 'briefing' ? ativos.filter((p) => p.tipo === 'projetista') : ativos).map((p) => p.nome), negocio.vendedora, negocio.projetista, ...ativos.map((p) => p.nome)].filter(Boolean))];
  const papel = (nome: string): string => { const p = ativos.find((x) => x.nome === nome); return p ? `${nome} (${p.tipo === 'projetista' ? 'projetista' : 'vendas'})` : nome; };

  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const inicio = `${textoDoCampo(f, 'dia')}T${textoDoCampo(f, 'hora')}`;
    const responsavel = textoDoCampo(f, 'responsavel');
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(inicio)) { setErro('Escolha o dia e a hora.'); return; }
    if (inicio < horarioDaLoja()) { setErro('Esse horário já passou. Escolha um dia e hora a partir de agora.'); return; }
    setErro('');
    const choque = conflito(negocio.id, tipo, inicio, responsavel);
    if (choque && aviso !== `${inicio}|${responsavel}|${choque}`) { setAviso(`${inicio}|${responsavel}|${choque}`); return; }
    agendar(negocio.id, tipo, { inicio, local: textoDoCampo(f, 'local'), responsavel, observacao: textoDoCampo(f, 'observacao') }, autor);
    setFeito(true);
  }

  const titulo = `${remarcar ? 'Remarcar' : 'Agendar'} ${ROTULO_COMPROMISSO[tipo].toLowerCase()}`;
  if (feito) return <Dialogo titulo={ROTULO_AGENDADO[tipo]} aoFechar={aoFechar}><Feito {...props} /></Dialogo>;
  const textoAviso = aviso.split('|')[2] ?? '';
  return (
    <Dialogo titulo={titulo} aoFechar={aoFechar}>
      <form onSubmit={salvar} noValidate className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Dia" name="dia" type="date" required min={horarioDaLoja().slice(0, 10)} defaultValue={v.dia} onChange={() => { setErro(''); setAviso(''); }} />
          <Campo rotulo="Hora" name="hora" type="time" required defaultValue={v.hora} onChange={() => { setErro(''); setAviso(''); }} />
        </div>
        <Seletor rotulo="Onde" nome="local" opcoes={LOCAIS} inicial={v.local} />
        <Seletor rotulo="Responsável" nome="responsavel" opcoes={nomes} inicial={v.responsavel} rotuloDe={papel} aoMudar={() => setAviso('')} />
        <Campo rotulo="Observação (opcional)" name="observacao" defaultValue={v.observacao} />
        {erro ? <p role="alert" className="text-sm text-erro">{erro}</p> : null}
        {textoAviso ? <p role="alert" className="rounded-xl bg-alerta/10 p-2.5 text-sm text-alerta">{textoAviso} Clique de novo para agendar assim mesmo.</p> : null}
        <div className="flex justify-end gap-2">
          <Botao type="button" variante="secundario" onClick={aoFechar}>Cancelar</Botao>
          <Botao type="submit">{textoAviso ? 'Agendar assim mesmo' : remarcar ? 'Remarcar' : 'Agendar'}</Botao>
        </div>
      </form>
    </Dialogo>
  );
}

interface PropsSeletor {
  readonly rotulo: string;
  readonly nome: string;
  readonly opcoes: readonly string[];
  readonly inicial: string;
  readonly rotuloDe?: (valor: string) => string;
  readonly aoMudar?: () => void;
}

function Seletor({ rotulo, nome, opcoes, inicial, rotuloDe = (v) => v, aoMudar }: PropsSeletor) {
  const lista = opcoes.includes(inicial) ? opcoes : [inicial, ...opcoes];
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {rotulo}
      <select name={nome} defaultValue={inicial} onChange={aoMudar} className="h-11 clay-campo rounded-xl px-3 text-sm font-normal">
        {lista.map((o) => <option key={o} value={o}>{rotuloDe(o)}</option>)}
      </select>
    </label>
  );
}
