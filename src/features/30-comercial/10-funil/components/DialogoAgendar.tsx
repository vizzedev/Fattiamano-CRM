/**
 * DMC:    FTT-30-10-50-400A
 * Título: Comercial › Funil › Agendar ou remarcar visita, briefing e apresentação
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { CalendarPlus } from 'lucide-react';
import { Botao, Campo } from '@/components/ui';
import { textoDoCampo } from '@/lib/formulario';
import { agendar, emDias } from '../../00-base/acoes-agenda';
import { compromissoAtual, responsavelDaEtapa, ROTULO_COMPROMISSO } from '../../00-base/etapas';
import { linkGoogleAgenda } from '../../00-base/google-agenda';
import type { Negocio, ResponsaveisEtapa, TipoCompromisso } from '../../00-base/schemas';
import { lerEstado, useComercial } from '../../00-base/store';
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

/** Valores do formulário: os do compromisso atual (remarcar) ou os padrões da etapa. */
function iniciais(n: Negocio, tipo: TipoCompromisso, responsaveis: ResponsaveisEtapa): Iniciais {
  const c = compromissoAtual(n, tipo);
  const aberto = c !== undefined && c.status !== 'realizado' && c.status !== 'cancelado';
  const padrao: Iniciais = { dia: emDias(1), hora: '10:00', local: tipo === 'briefing' ? 'Na obra' : 'Showroom', responsavel: responsavelDaEtapa({ ...n, etapa: tipo }, responsaveis).nome || n.vendedora, observacao: '' };
  if (!aberto || c.inicio === '') return padrao;
  return { dia: c.inicio.slice(0, 10), hora: c.inicio.slice(11, 16), local: c.local || padrao.local, responsavel: c.responsavel || padrao.responsavel, observacao: c.observacao };
}

function Feito({ negocio, tipo, nomeCliente, aoFechar }: Omit<Props, 'autor'>) {
  const c = compromissoAtual(lerEstado().negocios.find((n) => n.id === negocio.id) ?? negocio, tipo);
  const link = c ? linkGoogleAgenda(c, `${ROTULO_COMPROMISSO[tipo]}: ${nomeCliente}`, `${negocio.titulo}. Responsável: ${c.responsavel}.`) : '';
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p>{ROTULO_COMPROMISSO[tipo]} agendado. O card já está na etapa certa.</p>
      <div className="flex flex-wrap justify-end gap-2">
        {link ? <a href={link} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg border border-borda px-4 font-medium hover:bg-primaria-suave"><CalendarPlus size={16} aria-hidden /> Adicionar ao Google Agenda</a> : null}
        <Botao onClick={aoFechar}>Pronto</Botao>
      </div>
    </div>
  );
}

export function DialogoAgendar(props: Props) {
  const { negocio, tipo, autor, aoFechar } = props;
  const { profissionais, config } = useComercial();
  const [feito, setFeito] = useState(false);
  const atual = compromissoAtual(negocio, tipo);
  const remarcar = atual !== undefined && atual.inicio !== '' && atual.status !== 'realizado';
  const v = iniciais(negocio, tipo, config.responsaveis);
  const equipe = profissionais.filter((p) => p.ativo && (p.tipo === 'vendedora' || p.tipo === 'projetista')).map((p) => p.nome);
  const pessoas = [...new Set([negocio.vendedora, negocio.projetista, ...equipe].filter(Boolean))];

  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const inicio = `${textoDoCampo(f, 'dia')}T${textoDoCampo(f, 'hora')}`;
    agendar(negocio.id, tipo, { inicio, local: textoDoCampo(f, 'local'), responsavel: textoDoCampo(f, 'responsavel'), observacao: textoDoCampo(f, 'observacao') }, autor);
    setFeito(true);
  }

  const titulo = `${remarcar ? 'Remarcar' : 'Agendar'} ${ROTULO_COMPROMISSO[tipo].toLowerCase()}`;
  if (feito) return <Dialogo titulo={titulo} aoFechar={aoFechar}><Feito {...props} /></Dialogo>;
  return (
    <Dialogo titulo={titulo} aoFechar={aoFechar}>
      <form onSubmit={salvar} className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Dia" name="dia" type="date" required defaultValue={v.dia} />
          <Campo rotulo="Hora" name="hora" type="time" required defaultValue={v.hora} />
        </div>
        <Seletor rotulo="Onde" nome="local" opcoes={LOCAIS} inicial={v.local} />
        <Seletor rotulo="Responsável" nome="responsavel" opcoes={pessoas} inicial={v.responsavel} />
        <Campo rotulo="Observação (opcional)" name="observacao" defaultValue={v.observacao} />
        <div className="flex justify-end gap-2">
          <Botao type="button" variante="secundario" onClick={aoFechar}>Cancelar</Botao>
          <Botao type="submit">{remarcar ? 'Remarcar' : 'Agendar'}</Botao>
        </div>
      </form>
    </Dialogo>
  );
}

function Seletor({ rotulo, nome, opcoes, inicial }: { readonly rotulo: string; readonly nome: string; readonly opcoes: readonly string[]; readonly inicial: string }) {
  const lista = opcoes.includes(inicial) ? opcoes : [inicial, ...opcoes];
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {rotulo}
      <select name={nome} defaultValue={inicial} className="h-11 rounded-lg border border-borda bg-superficie px-3 text-sm font-normal">
        {lista.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
}
