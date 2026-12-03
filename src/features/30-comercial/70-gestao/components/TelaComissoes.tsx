/**
 * DMC:    FTT-30-70-70-400A
 * Título: Comercial › Gestão › Comissões das vendedoras e RT dos arquitetos no mês
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Painel } from '@/components/ui';
import { brl, agoraNaLoja } from '@/lib/formato';
import type { Negocio } from '../../00-base/schemas';
import { clienteDe, useComercial } from '../../00-base/store';
import { propostaDoNegocio } from '../../30-negociacao/doNegocio';
import type { Parametros } from '../../30-negociacao/logic';
import { comissoesPorVendedora, FAIXAS_COMISSAO, rtDosArquitetos, type VendaDoMes } from '../comissoes';

const TH = 'py-1.5 pr-3 text-left font-medium text-texto-suave';
const TD = 'py-1.5 pr-3';

function vendasDoMes(negocios: readonly Negocio[], mes: string, nomeDe: (n: Negocio) => string, p: Parametros): VendaDoMes[] {
  return negocios
    .filter((n) => n.situacao !== 'perdido' && n.contrato?.emitidoEm.startsWith(mes))
    .map((n) => ({ negocioId: n.id, cliente: nomeDe(n), vendedora: n.vendedora, arquiteto: n.arquiteto, valor: propostaDoNegocio(n, p)?.negociado ?? 0, rtPct: n.rtPct }));
}

function TabelaFaixas() {
  return (
    <Painel titulo="Faixas de comissão da vendedora">
      <ul className="grid gap-1 text-sm sm:grid-cols-2">
        {FAIXAS_COMISSAO.map((f) => <li key={f.rotulo} className="flex justify-between gap-3 border-b border-borda py-1"><span>{f.rotulo}</span><strong className="tabular-nums">{f.fixo > 0 ? `${brl(f.fixo)} fixo` : `${f.pct.toLocaleString('pt-BR')}%`}</strong></li>)}
      </ul>
      <p className="mt-2 text-xs text-texto-suave">A faixa vale sobre o total que a vendedora fechou no mês, somando todos os contratos.</p>
    </Painel>
  );
}

export function TelaComissoes() {
  const { negocios, clientes, config } = useComercial();
  const [mes, setMes] = useState(agoraNaLoja().slice(0, 7));
  const nomeDe = (n: Negocio): string => clienteDe(clientes, n.clienteId)?.nome ?? n.titulo;
  const vendas = vendasDoMes(negocios, mes, nomeDe, config.parametros);
  const linhas = comissoesPorVendedora(vendas);
  const rts = rtDosArquitetos(vendas);
  return (
    <section className="flex w-full min-w-0 flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="sr-only">Comissões e RT</h1>
        <label className="ml-auto flex items-center gap-2 text-sm text-texto-suave">Mês
          <input type="month" value={mes} onChange={(e) => setMes(e.currentTarget.value)} className="h-10 clay-campo rounded-xl px-2 text-sm text-texto" />
        </label>
      </header>
      <Painel titulo="Vendedoras">
        {linhas.length === 0 ? <p className="text-sm text-texto-suave">Nenhum contrato emitido neste mês.</p> : (
          <div className="-mx-4 overflow-x-auto px-4"><table className="w-full min-w-[30rem] text-sm tabular-nums">
            <thead><tr><th className={TH}>Vendedora</th><th className={TH}>Contratos</th><th className={TH}>Total vendido</th><th className={TH}>Faixa</th><th className={`${TH} text-right`}>Comissão</th></tr></thead>
            <tbody>{linhas.map((l) => <tr key={l.vendedora} className="border-t border-borda"><td className={`${TD} font-medium`}>{l.vendedora}</td><td className={TD}>{l.contratos}</td><td className={TD}>{brl(l.total)}</td><td className={TD}>{l.faixa.rotulo}</td><td className={`${TD} text-right font-semibold`}>{brl(l.comissao)}</td></tr>)}</tbody>
          </table></div>
        )}
      </Painel>
      <Painel titulo="RT dos arquitetos">
        {rts.length === 0 ? <p className="text-sm text-texto-suave">Nenhum contrato com arquiteto neste mês.</p> : (
          <div className="-mx-4 overflow-x-auto px-4"><table className="w-full min-w-[30rem] text-sm tabular-nums">
            <thead><tr><th className={TH}>Arquiteto</th><th className={TH}>Cliente</th><th className={TH}>Base</th><th className={TH}>RT</th><th className={`${TH} text-right`}>A pagar</th></tr></thead>
            <tbody>{rts.map((r) => <tr key={r.negocioId} className="border-t border-borda"><td className={`${TD} font-medium`}>{r.arquiteto}</td><td className={TD}><Link className="hover:underline" to={`/comercial/negocios/${r.negocioId}`}>{r.cliente}</Link></td><td className={TD}>{brl(r.base)}</td><td className={TD}>{r.rtPct.toLocaleString('pt-BR')}%</td><td className={`${TD} text-right font-semibold`}>{brl(r.valor)}</td></tr>)}</tbody>
          </table></div>
        )}
      </Painel>
      <TabelaFaixas />
    </section>
  );
}
