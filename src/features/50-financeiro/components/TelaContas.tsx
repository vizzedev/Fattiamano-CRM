/**
 * DMC:    FTT-50-10-10-400A
 * Título: Financeiro › Contas › A receber e A pagar (filtro por mês e situação, baixa e PDF para o Conta Azul)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, FileDown, Undo2 } from 'lucide-react';
import { AvisoExemplo } from '@/features/40-pos-venda';
import { brl, data } from '@/lib/formato';
import { mesesDe, situacao, type Lancamento, type Situacao, type Tipo } from '../lancamentos';
import { alternarBaixa, useLancamentos } from '../store';
import { nomeDoMes } from '../meses';

const TH = 'px-3 py-2.5 text-left text-[11px] font-semibold tracking-wide text-texto-suave uppercase';
const TD = 'px-3 py-2.5';
const FILTROS = [['abertos', 'Em aberto'], ['pagos', 'Pagos'], ['todos', 'Todos']] as const;
type Filtro = (typeof FILTROS)[number][0];

const SITUACAO: Readonly<Record<Situacao, { readonly texto: string; readonly classe: string }>> = {
  pago: { texto: 'Pago', classe: 'bg-sucesso/15 text-sucesso' },
  atrasado: { texto: 'Atrasado', classe: 'bg-erro/10 text-erro' },
  aberto: { texto: 'Em aberto', classe: 'bg-borda/60 text-texto' },
};

function passa(s: Situacao, f: Filtro): boolean {
  if (f === 'todos') return true;
  return f === 'pagos' ? s === 'pago' : s !== 'pago';
}

function Linha({ l, hoje, podeDesfazer }: { readonly l: Lancamento; readonly hoje: string; readonly podeDesfazer: boolean }) {
  const s = situacao(l, hoje);
  const botao = s === 'pago'
    ? podeDesfazer ? <button type="button" onClick={() => alternarBaixa(l.id, hoje)} className="inline-flex items-center gap-1 text-xs text-texto-suave hover:text-primaria print:hidden"><Undo2 size={12} aria-hidden /> Desfazer</button> : null
    : <button type="button" onClick={() => alternarBaixa(l.id, hoje)} className="inline-flex items-center gap-1 rounded-md border border-borda px-2 py-1 text-xs font-medium hover:border-primaria hover:text-primaria print:hidden"><Check size={12} aria-hidden /> Dar baixa</button>;
  return (
    <tr className="border-t border-borda sem-quebra">
      <td className={`${TD} tabular-nums`}>{data(l.vencimento)}</td>
      <td className={TD}><Link to={`/pos-venda/obras/${l.obraId}`} className="font-medium hover:text-primaria">{l.cliente}</Link><p className="font-mono text-xs text-texto-suave">{l.codigo}</p></td>
      <td className={TD}>{l.descricao}<p className="text-xs text-texto-suave">{l.categoria}</p></td>
      <td className={`${TD} text-right font-semibold tabular-nums`}>{brl(l.valor)}</td>
      <td className={TD}><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${SITUACAO[s].classe}`}>{SITUACAO[s].texto}</span>{l.pagoEm ? <p className="mt-0.5 text-xs text-texto-suave">em {data(l.pagoEm)}</p> : null}</td>
      <td className={`${TD} text-right`}>{botao}</td>
    </tr>
  );
}

function Filtros({ meses, mes, setMes, filtro, setFiltro }: { readonly meses: readonly string[]; readonly mes: string; readonly setMes: (m: string) => void; readonly filtro: Filtro; readonly setFiltro: (f: Filtro) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      <select value={mes} onChange={(e) => setMes(e.target.value)} aria-label="Mês do vencimento" className="clay-campo rounded-lg px-2 py-1.5 text-sm">
        <option value="">Todos os meses</option>
        {meses.map((m) => <option key={m} value={m}>{nomeDoMes(m)}</option>)}
      </select>
      <div role="radiogroup" aria-label="Situação" className="flex rounded-full bg-(--clay-neutro) p-0.5 text-xs">
        {FILTROS.map(([v, r]) => <button key={v} type="button" role="radio" aria-checked={filtro === v} onClick={() => setFiltro(v)} className={`rounded-full px-3 py-1 font-medium ${filtro === v ? 'clay bg-(--clay-neutro-forte)' : 'text-texto-suave'}`}>{r}</button>)}
      </div>
    </div>
  );
}

export function TelaContas({ tipo }: { readonly tipo: Tipo }) {
  const { lancamentos, hoje, baixadas } = useLancamentos();
  const [mes, setMes] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('abertos');
  const doTipo = lancamentos.filter((l) => l.tipo === tipo);
  const lista = doTipo.filter((l) => (mes === '' || l.vencimento.startsWith(mes)) && passa(situacao(l, hoje), filtro));
  const total = lista.reduce((s, l) => s + l.valor, 0);
  const titulo = tipo === 'receber' ? 'Contas a receber' : 'Contas a pagar';
  return (
    <section className="flex flex-col gap-4">
      <AvisoExemplo>{tipo === 'receber' ? 'As parcelas nascem do cronograma do contrato assinado.' : 'Fábrica, frete, montagem e comissões nascem dos eventos do pós-venda, com vencimento no dia 5.'} Dar baixa aqui não grava nada.</AvisoExemplo>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Filtros meses={mesesDe(doTipo)} mes={mes} setMes={setMes} filtro={filtro} setFiltro={setFiltro} />
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-md border border-borda px-3 py-1.5 text-xs font-medium hover:border-primaria hover:text-primaria print:hidden"><FileDown size={14} aria-hidden /> Exportar PDF para o Conta Azul</button>
      </div>
      <div className="area-impressao clay relative overflow-x-auto rounded-3xl">
        <p className="hidden px-3 pt-3 text-sm font-semibold print:block">Fattiamano · {titulo}{mes ? ` · ${nomeDoMes(mes)}` : ''} · {lista.length} lançamentos · {brl(total)}</p>
        <table className="w-full min-w-[48rem] text-sm">
          <thead className="bg-borda/25"><tr><th className={TH}>Vencimento</th><th className={TH}>Cliente</th><th className={TH}>Descrição</th><th className={`${TH} text-right`}>Valor</th><th className={TH}>Situação</th><th className={TH}><span className="sr-only">Ações</span></th></tr></thead>
          <tbody>{lista.map((l) => <Linha key={l.id} l={l} hoje={hoje} podeDesfazer={baixadas.has(l.id)} />)}</tbody>
          <tfoot><tr className="border-t-2 border-borda"><td className={`${TD} font-semibold`} colSpan={3}>{lista.length} lançamento{lista.length === 1 ? '' : 's'}</td><td className={`${TD} text-right font-semibold tabular-nums`}>{brl(total)}</td><td colSpan={2} /></tr></tfoot>
        </table>
        {lista.length === 0 ? <p className="px-3 py-6 text-center text-sm text-texto-suave">Nada neste filtro.</p> : null}
      </div>
    </section>
  );
}
