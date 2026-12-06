/**
 * DMC:    FTT-40-40-10-400A
 * Título: Pós-venda › Fábrica › Saldo de cada cliente na fábrica e transferência com aprovação da diretoria
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightLeft, Clock } from 'lucide-react';
import { brl } from '@/lib/formato';
import { CampoMoeda } from '@/components/ui';
import { custoEnviado, entradaRecebida, saldoNaFabrica } from '../logic';
import type { Obra } from '../schemas';
import { useObras } from '../store';
import { AvisoExemplo } from './AvisoExemplo';

const TH = 'px-3 py-3 text-left text-[11px] font-semibold tracking-wide text-texto-suave uppercase';
const TD = 'px-3 py-3';

interface Pedido { readonly de: string; readonly para: string; readonly valor: number }

function Transferir({ origem, obras, aoPedir }: { readonly origem: Obra; readonly obras: readonly Obra[]; readonly aoPedir: (p: Pedido) => void }) {
  const [para, setPara] = useState('');
  const [valor, setValor] = useState(0);
  const max = saldoNaFabrica(origem);
  const ok = para !== '' && valor > 0 && valor <= max;
  return (
    <div className="flex flex-wrap items-end gap-2 rounded-2xl bg-borda/25 p-3 text-sm">
      <label className="flex min-w-[12rem] flex-1 flex-col gap-1 text-xs font-medium">Usar no cliente
        <select value={para} onChange={(e) => setPara(e.target.value)} className="clay-campo rounded-lg px-2 py-1.5 text-sm">
          <option value="">Escolha…</option>
          {obras.filter((o) => o.id !== origem.id).map((o) => <option key={o.id} value={o.cliente}>{o.cliente}</option>)}
        </select>
      </label>
      <label className="flex w-44 flex-col gap-1 text-xs font-medium">Valor (até {brl(max)})<CampoMoeda valor={valor} aoMudar={(v) => setValor(Number.isNaN(v) ? 0 : v)} /></label>
      <button type="button" disabled={!ok} onClick={() => aoPedir({ de: origem.cliente, para, valor })} className="clay-primario rounded-md px-3 py-1.5 text-xs font-semibold disabled:opacity-50">Pedir à diretoria</button>
    </div>
  );
}

function Linha({ o, obras, aoPedir }: { readonly o: Obra; readonly obras: readonly Obra[]; readonly aoPedir: (p: Pedido) => void }) {
  const [aberto, setAberto] = useState(false);
  const saldo = saldoNaFabrica(o);
  return (
    <>
      <tr className="border-t border-borda">
        <td className={TD}><Link to={`/pos-venda/obras/${o.id}`} className="font-medium hover:text-primaria">{o.cliente}</Link><p className="font-mono text-xs text-texto-suave">{o.codigo}</p></td>
        <td className={`${TD} text-right tabular-nums`}>{brl(entradaRecebida(o))}</td>
        <td className={`${TD} text-right tabular-nums`}>{brl(custoEnviado(o))}</td>
        <td className={`${TD} text-right font-semibold tabular-nums ${saldo >= 0 ? 'text-sucesso' : 'text-erro'}`}>{brl(saldo)}</td>
        <td className={`${TD} text-right`}>
          {saldo > 0 ? <button type="button" onClick={() => setAberto(!aberto)} className="inline-flex items-center gap-1 rounded-md border border-borda px-2 py-1 text-xs font-medium whitespace-nowrap hover:border-primaria hover:text-primaria"><ArrowRightLeft size={13} aria-hidden /> Usar em outro cliente</button> : null}
        </td>
      </tr>
      {aberto ? <tr><td colSpan={5} className="px-3 pb-3"><Transferir origem={o} obras={obras} aoPedir={(p) => { aoPedir(p); setAberto(false); }} /></td></tr> : null}
    </>
  );
}

export function TelaSaldoFabrica() {
  const obras = useObras();
  const [pedidos, setPedidos] = useState<readonly Pedido[]>([]);
  const comFabrica = obras.filter((o) => o.entradaPagas > 0);
  const total = comFabrica.reduce((s, o) => s + saldoNaFabrica(o), 0);
  return (
    <section className="flex flex-col gap-4">
      <AvisoExemplo>Saldo na fábrica = entrada recebida menos os pedidos já enviados. O crédito de um cliente só vai para outro com aprovação da diretoria.</AvisoExemplo>
      <p className="text-sm text-texto-suave">Saldo somado de todos os clientes: <strong className="text-texto tabular-nums">{brl(total)}</strong></p>
      {pedidos.length > 0 ? (
        <ul className="flex flex-col gap-1.5">
          {pedidos.map((p) => <li key={`${p.de}-${p.para}-${p.valor}`} className="flex items-center gap-2 rounded-2xl bg-alerta/10 px-3 py-2 text-sm"><Clock size={14} aria-hidden className="text-alerta" /> {brl(p.valor)} de {p.de} para {p.para}: aguardando a diretoria (no app de verdade, o pedido aparece em Aprovações).</li>)}
        </ul>
      ) : null}
      <div className="clay overflow-x-auto rounded-3xl">
        <table className="w-full min-w-[44rem] text-sm">
          <thead className="bg-borda/25"><tr><th className={TH}>Cliente</th><th className={`${TH} text-right`}>Entrada recebida</th><th className={`${TH} text-right`}>Pedidos enviados</th><th className={`${TH} text-right`}>Saldo na fábrica</th><th className={TH} /></tr></thead>
          <tbody>{comFabrica.map((o) => <Linha key={o.id} o={o} obras={obras} aoPedir={(p) => setPedidos((atual) => [...atual, p])} />)}</tbody>
        </table>
      </div>
    </section>
  );
}
