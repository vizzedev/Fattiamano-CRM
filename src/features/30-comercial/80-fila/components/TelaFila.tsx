/**
 * DMC:    FTT-30-80-00-400A
 * Título: Comercial › Fila e briefing › Tela da fila de orçamentos (abas, "só os meus", pegar e passar)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, ClipboardList } from 'lucide-react';
import { Etiqueta, Painel } from '@/components/ui';
import { pode, type Perfil } from '@/features/10-acesso';
import { brl, data } from '@/lib/formato';
import type { Negocio } from '../../00-base/schemas';
import { clienteDe, hoje, useComercial } from '../../00-base/store';
import { propostaDoNegocio } from '../../30-negociacao/doNegocio';
import { definirProjetista } from '../acoes';
import { BRIEFING_VAZIO, MODELO_DE_PARTIDA, progressoDoBriefing } from '../briefing';
import { ABAS_FILA, naAba, ordenarFila, ROTULO_ABA, ROTULO_SITUACAO, situacaoDoPedido, TOM_SITUACAO, type AbaFila } from '../fila';
import { rotuloVersao } from '../../00-base/logic';

/** Gestão da fila: passa o pedido para qualquer projetista. */
const GESTAO_FILA: ReadonlySet<string> = new Set(['diretoria', 'gerente_comercial', 'gerente_projetos', 'supervisao_tecnica']);

interface Contexto {
  readonly perfil: Perfil;
  readonly projetistas: readonly string[];
  /** Nome da própria pessoa no cadastro de projetistas, se for projetista. */
  readonly eu: string;
}

function Prazo({ prazo }: { readonly prazo: string }) {
  if (!prazo) return <span className="text-texto-suave">sem prazo</span>;
  const atrasado = prazo < hoje();
  return <span className={atrasado ? 'font-semibold text-erro' : ''}><CalendarClock size={12} aria-hidden className="mr-1 inline" />{atrasado ? 'era para ' : 'até '}{data(prazo)}</span>;
}

const SELECT = 'h-8 max-w-full clay-campo rounded-xl px-2 text-xs disabled:opacity-60';
const BOTAO = 'rounded-full px-3 py-1 text-xs font-medium text-texto-suave hover:bg-superficie/70 hover:text-texto';

function Devolver({ n, eu, autor }: { readonly n: Negocio; readonly eu: string; readonly autor: string }) {
  if (eu === '' || n.projetista !== eu) return null;
  return <button type="button" className={BOTAO} onClick={() => definirProjetista(n.id, '', autor)}>Devolver à fila</button>;
}

const aberto = (n: Negocio): boolean => { const s = situacaoDoPedido(n); return s === 'na_fila' || s === 'em_projeto'; };

function Acoes({ n, ctx }: { readonly n: Negocio; readonly ctx: Contexto }) {
  const s = situacaoDoPedido(n);
  if (!pode(ctx.perfil, 'fila', true) || !aberto(n)) return null;
  const gestao = GESTAO_FILA.has(ctx.perfil.papel);
  const autor = ctx.perfil.nome;
  return (
    <span className="flex flex-wrap items-center gap-1">
      {s === 'na_fila' && ctx.eu ? <button type="button" className="clay-primario rounded-full px-3 py-1 text-xs font-medium text-white" onClick={() => definirProjetista(n.id, ctx.eu, autor)}>Pegar para mim</button> : null}
      {gestao ? (
        <select aria-label={`Passar o orçamento de ${n.titulo}`} className={SELECT} value={n.projetista} onChange={(e) => definirProjetista(n.id, e.currentTarget.value, autor)}>
          <option value="">{s === 'na_fila' ? 'Passar para…' : 'Na fila (ninguém)'}</option>
          {ctx.projetistas.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      ) : null}
      {s === 'em_projeto' && !gestao ? <Devolver n={n} eu={ctx.eu} autor={autor} /> : null}
    </span>
  );
}

function Detalhes({ n }: { readonly n: Negocio }) {
  const { config } = useComercial();
  const valor = propostaDoNegocio(n, config.parametros)?.negociado;
  return (
    <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-texto-suave">
      <Prazo prazo={n.pedido?.prazo ?? ''} />
      <span>pedido por {n.pedido?.pedidoPor || n.vendedora}</span>
      <span>com {n.projetista || 'ninguém'}</span>
      {n.versaoProjeto > 0 ? <span>{rotuloVersao(n.versaoProjeto)}{valor ? ` · ${brl(valor)}` : ''}</span> : null}
    </p>
  );
}

function AtalhoBriefing({ n, perfil }: { readonly n: Negocio; readonly perfil: Perfil }) {
  const { config } = useComercial();
  if (!pode(perfil, 'briefing')) return null;
  const b = progressoDoBriefing(config.modeloBriefing ?? MODELO_DE_PARTIDA, n.briefing ?? BRIEFING_VAZIO);
  return (
    <Link to={`/comercial/negocios/${n.id}/briefing`} className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-texto-suave hover:bg-superficie/70 hover:text-texto">
      <ClipboardList size={12} aria-hidden /> Briefing {b.total > 0 ? `${b.feitas}/${b.total}` : ''}
    </Link>
  );
}

function Linha({ n, ctx }: { readonly n: Negocio; readonly ctx: Contexto }) {
  const { clientes } = useComercial();
  const s = situacaoDoPedido(n);
  const nome = clienteDe(clientes, n.clienteId)?.nome ?? n.titulo;
  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-2 py-3">
      <div className="min-w-0 flex-1 basis-64">
        <p className="flex flex-wrap items-center gap-2"><Link to={`/comercial/negocios/${n.id}`} className="font-semibold hover:text-primaria">{nome}</Link><Etiqueta tom={TOM_SITUACAO[s]}>{ROTULO_SITUACAO[s]}</Etiqueta></p>
        <p className="mt-0.5 text-sm break-words">{n.pedido?.descricao}</p>
        <Detalhes n={n} />
      </div>
      <span className="flex flex-wrap items-center gap-2">
        <AtalhoBriefing n={n} perfil={ctx.perfil} />
        <Acoes n={n} ctx={ctx} />
      </span>
    </li>
  );
}

function meu(n: Negocio, perfil: Perfil, eu: string): boolean {
  return (eu !== '' && n.projetista === eu) || n.pedido?.pedidoPor === perfil.nome || n.vendedora === perfil.nome.split(' ')[0];
}

export function TelaFila({ perfil }: { readonly perfil: Perfil }) {
  const { negocios, profissionais } = useComercial();
  const [aba, setAba] = useState<AbaFila>('abertos');
  const [soMeus, setSoMeus] = useState(perfil.papel === 'projetista' || perfil.papel === 'vendedor');
  const projetistas = profissionais.filter((p) => p.ativo && p.tipo === 'projetista').map((p) => p.nome);
  const ctx: Contexto = { perfil, projetistas, eu: projetistas.find((p) => p === perfil.nome) ?? '' };
  const pedidos = negocios.filter((n) => n.pedido && (!soMeus || meu(n, perfil, ctx.eu)));
  const lista = ordenarFila(pedidos.filter((n) => naAba(aba, situacaoDoPedido(n))));
  return (
    <section className="flex w-full min-w-0 flex-col gap-4">
      <h1 className="sr-only">Fila de orçamentos</h1>
      <div className="flex flex-wrap items-center gap-3">
        <div className="clay-afundado flex max-w-full gap-1 overflow-x-auto rounded-full p-1.5" role="tablist" aria-label="Situação">
          {ABAS_FILA.map((a) => (
            <button key={a} type="button" role="tab" aria-selected={aba === a} onClick={() => setAba(a)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium whitespace-nowrap ${aba === a ? 'clay-primario text-white' : 'text-texto-suave hover:text-texto'}`}>
              {ROTULO_ABA[a]} ({pedidos.filter((n) => naAba(a, situacaoDoPedido(n))).length})
            </button>
          ))}
        </div>
        <label className="ml-auto flex items-center gap-2 text-sm">
          <input type="checkbox" checked={soMeus} onChange={(e) => setSoMeus(e.currentTarget.checked)} className="h-4 w-4 accent-primaria" /> Só os meus
        </label>
      </div>
      <Painel>
        {lista.length === 0 ? <p className="text-sm text-texto-suave">Nenhum pedido aqui. Os pedidos nascem na página do negócio, no botão "Pedir orçamento".</p> : null}
        <ul className="divide-y divide-borda">{lista.map((n) => <Linha key={n.id} n={n} ctx={ctx} />)}</ul>
      </Painel>
    </section>
  );
}
