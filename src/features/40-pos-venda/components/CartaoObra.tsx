/**
 * DMC:    FTT-40-10-20-400A
 * Título: Pós-venda › Funil › Cartão da obra (cliente, valor e o número que importa na etapa)
 * BREX:   FTT-00-00-00-022A
 */
import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { brlCurto, data } from '@/lib/formato';
import { cobertura, fimDosAjustes, parada, progressoMontagem, saldoNaFabrica } from '../logic';
import type { EtapaPos, Obra } from '../schemas';

type Tom = 'neutro' | 'petroleo' | 'alerta' | 'sucesso' | 'erro';

/** Mesmas cores da Etiqueta, mas o texto quebra linha dentro do cartão estreito. */
const TOM: Readonly<Record<Tom, string>> = {
  neutro: 'bg-borda/60 text-texto', petroleo: 'bg-petroleo/15 text-petroleo', alerta: 'bg-alerta/15 text-alerta',
  sucesso: 'bg-sucesso/15 text-sucesso', erro: 'bg-erro/10 text-erro',
};
interface Indicador { readonly texto: string; readonly tom: Tom }

function deCobertura(o: Obra): Indicador {
  const c = cobertura(o);
  return { texto: `Entrada cobre ${c.pct}% da fábrica`, tom: c.tom };
}

function deMontagem(o: Obra): Indicador {
  const p = progressoMontagem(o);
  return { texto: `${p.feitos} de ${p.total} ambientes montados`, tom: p.feitos === p.total ? 'sucesso' : 'petroleo' };
}

function dePedido(o: Obra): Indicador {
  const p = o.pedidos[0];
  return p?.previsaoDespacho ? { texto: `Despacho previsto ${data(p.previsaoDespacho)}`, tom: 'petroleo' } : { texto: `Saldo na fábrica ${brlCurto(saldoNaFabrica(o))}`, tom: 'neutro' };
}

/** O que cada etapa mostra no cartão. */
const INDICADOR: Readonly<Record<EtapaPos, (o: Obra) => Indicador>> = {
  aguardando_entrada: deCobertura,
  medicao: (o) => ({ texto: `${o.ambientes.length} ambientes para medir`, tom: 'neutro' }),
  conferencia_pi: (o) => ({ texto: `${o.ambientes.length} ambientes no PI`, tom: 'neutro' }),
  implantacao: deCobertura,
  producao: dePedido,
  frete: (o) => ({ texto: o.frete ? `${o.frete.transportadora} · chega ${data(o.frete.previsao)}` : 'Sem transportadora', tom: o.frete ? 'petroleo' : 'alerta' }),
  entrega: deMontagem,
  montagem: deMontagem,
  vistoria: (o) => (o.termo ? { texto: 'Termo registrado', tom: 'sucesso' } : { texto: 'Falta o termo de entrega', tom: 'alerta' }),
  ajustes: (o) => ({ texto: `Até ${data(fimDosAjustes(o) ?? o.assinadoEm)} · ${o.posObra.filter((p) => !p.feito).length} pendências`, tom: 'neutro' }),
  finalizado: () => ({ texto: 'Obra encerrada', tom: 'sucesso' }),
};

export function CartaoObra({ obra }: { readonly obra: Obra }) {
  const ind = INDICADOR[obra.etapa](obra);
  return (
    <Link to={`/pos-venda/obras/${obra.id}`} className="clay block rounded-2xl p-3 transition-transform hover:-translate-y-0.5 focus-visible:-translate-y-0.5">
      <p className="flex items-center justify-between gap-2">
        <span className="truncate text-sm font-semibold">{obra.cliente}</span>
        {parada(obra) ? <span className="flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-alerta" title="Parada há mais de 7 dias"><AlertTriangle size={12} aria-hidden />{obra.diasNaEtapa}d</span> : <span className="shrink-0 text-[11px] text-texto-suave">{obra.diasNaEtapa}d</span>}
      </p>
      <p className="mt-0.5 flex items-center justify-between gap-2 text-xs text-texto-suave">
        <span className="font-mono">{obra.codigo}</span>
        <span className="tabular-nums">{brlCurto(obra.valorContrato)}</span>
      </p>
      <p className={`mt-2 inline-block rounded-xl px-2 py-0.5 text-xs leading-snug font-medium ${TOM[ind.tom]}`}>{ind.texto}</p>
    </Link>
  );
}
