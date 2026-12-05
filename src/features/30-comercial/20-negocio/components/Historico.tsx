/**
 * DMC:    FTT-30-20-20-400A
 * Título: Comercial › Negócio › Histórico e registro de contato
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { MapPin, PenTool, Phone, Sparkles, Users, type LucideIcon } from 'lucide-react';
import { Botao, MostrarMais, Painel } from '@/components/ui';
import { usePaginacaoServidor } from '@/lib/usePaginacao';
import { dataHora } from '@/lib/formato';
import { textoDoCampo } from '@/lib/formulario';
import type { Atividade, Negocio } from '../../00-base/schemas';
import { registrarContato } from '../../00-base/acoes-negocio';
import { emDias } from '../../00-base/acoes-agenda';
import { hoje } from '../../00-base/store';
import { lerAtividades } from '../../00-base/banco/api';
import { useSincronia } from '../../00-base/banco/sincronia';

const ROTULO: Readonly<Record<Atividade['tipo'], string>> = { contato: 'Contato', visita: 'Visita', reuniao: 'Reunião', projeto: 'Projeto', sistema: 'Sistema' };
const TIPOS_MANUAIS = ['contato', 'visita', 'reuniao'] as const satisfies readonly Atividade['tipo'][];

function tipoDoTexto(valor: FormDataEntryValue | null): Atividade['tipo'] {
  return TIPOS_MANUAIS.find((t) => t === valor) ?? 'contato';
}

const CAMPO = 'h-10 clay-campo rounded-xl px-2 text-sm';

function FormRegistro({ negocio, autor, aoTerminar }: { readonly negocio: Negocio; readonly autor: string; readonly aoTerminar: () => void }) {
  const [erro, setErro] = useState('');
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const texto = textoDoCampo(f, 'texto');
    const dia = textoDoCampo(f, 'dia') || hoje();
    const proximoContato = textoDoCampo(f, 'proximo');
    if (texto.length < 3) { setErro('Escreva o que foi conversado.'); return; }
    if (dia > hoje()) { setErro('O dia do contato não pode ser no futuro. Para marcar o próximo, use "Próximo contato".'); return; }
    if (proximoContato !== '' && proximoContato < hoje()) { setErro('O próximo contato precisa ser hoje ou depois.'); return; }
    registrarContato(negocio.id, { texto, tipo: tipoDoTexto(f.get('tipo')), dia, proximoContato }, autor);
    aoTerminar();
  }
  return (
    <form onSubmit={enviar} noValidate className="mb-4 flex flex-col gap-2 rounded-2xl bg-fundo p-3">
      <div className="grid gap-2 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-xs text-texto-suave">Tipo
          <select name="tipo" className={CAMPO}>{TIPOS_MANUAIS.map((t) => <option key={t} value={t}>{ROTULO[t]}</option>)}</select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-texto-suave">Dia do contato
          <input type="date" name="dia" max={hoje()} defaultValue={hoje()} className={CAMPO} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-texto-suave">Próximo contato
          <input type="date" name="proximo" min={hoje()} defaultValue={emDias(3)} className={CAMPO} />
        </label>
      </div>
      <textarea name="texto" rows={3} placeholder="O que foi conversado e o próximo passo" onChange={() => setErro('')} className="clay-campo rounded-xl p-2 text-sm" />
      {erro ? <p role="alert" className="text-xs text-erro">{erro}</p> : null}
      <div className="flex gap-2">
        <Botao type="submit">Salvar</Botao>
        <Botao type="button" variante="secundario" onClick={aoTerminar}>Cancelar</Botao>
      </div>
    </form>
  );
}

/**
 * Com o banco ligado, o histórico vem do banco por página (30 por vez), somado ao que acabou de
 * ser registrado nesta tela e ainda está gravando. No protótipo, só o que está em memória.
 */
function useAtividades(negocio: Negocio) {
  const { modo, versao } = useSincronia();
  const doBanco = modo === 'banco';
  const banco = usePaginacaoServidor<Atividade>(['atividades', negocio.id, versao], (p) => lerAtividades(negocio.id, p), doBanco);
  if (!doBanco) return { lista: negocio.atividades.slice(0, 30), restantes: 0, mostrarMais: () => undefined, carregando: false };
  const vistos = new Set(banco.visiveis.map((a) => a.id));
  const lista = [...negocio.atividades.filter((a) => !vistos.has(a.id)), ...banco.visiveis].sort((x, y) => y.data.localeCompare(x.data));
  return { lista, restantes: banco.restantes, mostrarMais: banco.mostrarMais, carregando: banco.carregando };
}

const ICONE: Readonly<Record<Atividade['tipo'], LucideIcon>> = { contato: Phone, visita: MapPin, reuniao: Users, projeto: PenTool, sistema: Sparkles };

/** Um registro da linha do tempo: ícone do tipo na linha, quem e quando em cima, o texto com respiro. */
function Registro({ a }: { readonly a: Atividade }) {
  const Icone = ICONE[a.tipo];
  const sistema = a.tipo === 'sistema';
  return (
    <li className="relative flex gap-3 pb-5 last:pb-0 [&:last-child>span:first-child]:hidden">
      <span aria-hidden className="absolute top-8 bottom-0 left-[15px] w-px bg-borda" />
      <span aria-hidden className={`relative flex size-8 shrink-0 items-center justify-center rounded-full ${sistema ? 'bg-borda/50 text-texto-suave' : 'bg-primaria-suave text-primaria-escura'}`}><Icone size={14} /></span>
      <div className="min-w-0 flex-1 pt-1">
        <p className="flex flex-wrap items-baseline gap-x-2 text-xs text-texto-suave">
          <span className={`font-semibold ${sistema ? '' : 'text-texto'}`}>{ROTULO[a.tipo]}</span>
          <span>{a.autor}</span>
          <time dateTime={a.data} className="ml-auto tabular-nums">{dataHora(a.data)}</time>
        </p>
        <p className={`mt-1 text-sm leading-relaxed ${sistema ? 'text-texto-suave' : ''}`}>{a.texto}</p>
      </div>
    </li>
  );
}

export function Historico({ negocio, autor }: { readonly negocio: Negocio; readonly autor: string }) {
  const [aberto, setAberto] = useState(false);
  const { lista, restantes, mostrarMais, carregando } = useAtividades(negocio);
  return (
    <Painel titulo="Histórico" acao={aberto ? null : <Botao variante="secundario" className="h-8" onClick={() => setAberto(true)}>+ Registrar</Botao>}>
      {aberto ? <FormRegistro negocio={negocio} autor={autor} aoTerminar={() => setAberto(false)} /> : null}
      {lista.length === 0 && !carregando ? <p className="text-sm text-texto-suave">Nenhum registro ainda. Registre o primeiro contato.</p> : null}
      <ol className="cascata flex flex-col">
        {lista.map((a) => <Registro key={a.id} a={a} />)}
      </ol>
      <MostrarMais restantes={restantes} mostrarMais={mostrarMais} carregando={carregando} automatico={false} className="mt-2" />
    </Painel>
  );
}
