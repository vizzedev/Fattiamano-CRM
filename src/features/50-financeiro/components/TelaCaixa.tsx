/**
 * DMC:    FTT-50-20-10-400A
 * Título: Financeiro › Caixa › Caixa do mês (previsto contra realizado, por categoria)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { FileDown } from 'lucide-react';
import { AvisoExemplo } from '@/features/40-pos-venda';
import { brl } from '@/lib/formato';
import { CATEGORIAS, mesesDe, resumoDoMes, type Lancamento } from '../lancamentos';
import { nomeDoMes } from '../meses';
import { useLancamentos } from '../store';

const TH = 'px-3 py-2.5 text-left text-[11px] font-semibold tracking-wide text-texto-suave uppercase';
const TD = 'px-3 py-2.5 tabular-nums';

function Numero({ rotulo, previsto, realizado, tom }: { readonly rotulo: string; readonly previsto: number; readonly realizado: number; readonly tom: string }) {
  return (
    <div className="clay min-w-0 rounded-2xl px-4 py-3">
      <p className="text-[11px] font-semibold tracking-wide text-texto-suave uppercase">{rotulo}</p>
      <p className={`mt-0.5 text-lg font-semibold tabular-nums ${tom}`}>{brl(realizado)}</p>
      <p className="text-xs text-texto-suave">de {brl(previsto)} previstos</p>
    </div>
  );
}

function PorCategoria({ lancs, mes }: { readonly lancs: readonly Lancamento[]; readonly mes: string }) {
  const linhas = CATEGORIAS.map((c) => {
    const daCat = lancs.filter((l) => l.categoria === c);
    const r = resumoDoMes(daCat, mes);
    return { c, previsto: r.receberPrevisto + r.pagarPrevisto, realizado: r.recebido + r.pago, entra: daCat[0]?.tipo === 'receber' };
  }).filter((l) => l.previsto > 0 || l.realizado > 0);
  return (
    <div className="area-impressao clay relative overflow-x-auto rounded-3xl">
      <p className="hidden px-3 pt-3 text-sm font-semibold print:block">Fattiamano · Caixa de {nomeDoMes(mes)}</p>
      <table className="w-full min-w-[30rem] text-sm">
        <thead className="bg-borda/25"><tr><th className={TH}>Categoria</th><th className={`${TH} text-right`}>Previsto</th><th className={`${TH} text-right`}>Realizado</th></tr></thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.c} className="border-t border-borda">
              <td className="px-3 py-2.5">{l.c}<span className={`ml-2 text-xs ${l.entra ? 'text-sucesso' : 'text-erro'}`}>{l.entra ? 'entra' : 'sai'}</span></td>
              <td className={`${TD} text-right`}>{brl(l.previsto)}</td>
              <td className={`${TD} text-right font-semibold`}>{brl(l.realizado)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {linhas.length === 0 ? <p className="px-3 py-6 text-center text-sm text-texto-suave">Nenhum lançamento neste mês.</p> : null}
    </div>
  );
}

export function TelaCaixa() {
  const { lancamentos, hoje } = useLancamentos();
  const meses = mesesDe(lancamentos);
  const [mes, setMes] = useState(hoje.slice(0, 7));
  const r = resumoDoMes(lancamentos, mes);
  return (
    <section className="flex flex-col gap-4">
      <AvisoExemplo>Previsto pelo vencimento; realizado pela data da baixa.</AvisoExemplo>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <select value={mes} onChange={(e) => setMes(e.target.value)} aria-label="Mês" className="clay-campo rounded-lg px-2 py-1.5 text-sm">
          {(meses.includes(mes) ? meses : [mes, ...meses]).map((m) => <option key={m} value={m}>{nomeDoMes(m)}</option>)}
        </select>
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-md border border-borda px-3 py-1.5 text-xs font-medium hover:border-primaria hover:text-primaria"><FileDown size={14} aria-hidden /> Exportar PDF</button>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Numero rotulo="Entrou" previsto={r.receberPrevisto} realizado={r.recebido} tom="text-sucesso" />
        <Numero rotulo="Saiu" previsto={r.pagarPrevisto} realizado={r.pago} tom="text-erro" />
        <Numero rotulo="Saldo do mês" previsto={r.receberPrevisto - r.pagarPrevisto} realizado={r.recebido - r.pago} tom="" />
      </div>
      <PorCategoria lancs={lancamentos} mes={mes} />
    </section>
  );
}
