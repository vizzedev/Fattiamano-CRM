/**
 * DMC:    FTT-40-20-20-400A
 * Título: Pós-venda › Obra › Pedidos à fábrica, cobertura da entrada, saldo na fábrica e frete
 * BREX:   FTT-00-00-00-022A
 */
import { Factory, Lock, Truck } from 'lucide-react';
import { brl, data } from '@/lib/formato';
import { Painel } from '@/components/ui';
import { cobertura, saldoNaFabrica } from '../logic';
import { ROTULO_PEDIDO, type Obra } from '../schemas';

const BARRA = { sucesso: 'bg-sucesso', alerta: 'bg-alerta', erro: 'bg-erro' } as const;
const TH = 'px-2 py-2 text-left text-[11px] font-semibold tracking-wide text-texto-suave uppercase';

function BarraCobertura({ obra }: { readonly obra: Obra }) {
  const c = cobertura(obra);
  return (
    <div>
      <p className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span>Entrada recebida <strong className="tabular-nums">{brl(c.recebido)}</strong></span>
        <span className="text-texto-suave">custo de fábrica <strong className="text-texto tabular-nums">{brl(c.custo)}</strong></span>
      </p>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-borda/60" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(c.pct, 100)} aria-label="Cobertura da entrada sobre o custo de fábrica">
        <div className={`h-full rounded-full ${BARRA[c.tom]}`} style={{ width: `${Math.min(c.pct, 100)}%` }} />
      </div>
      <p className="mt-1 text-xs text-texto-suave">
        {c.tom === 'sucesso' ? 'A entrada cobre a fábrica: o pedido pode sair.' : <span className="inline-flex items-center gap-1"><Lock size={12} aria-hidden /> Enviar pedido fica travado até a entrada cobrir a fábrica ({c.pct}%), ou a diretoria liberar.</span>}
      </p>
    </div>
  );
}

function SaldoFabrica({ obra }: { readonly obra: Obra }) {
  const saldo = saldoNaFabrica(obra);
  const tom = saldo >= 0 ? 'text-sucesso' : 'text-erro';
  return (
    <p className="rounded-2xl bg-borda/25 px-3 py-2 text-sm">
      Saldo do cliente na fábrica: <strong className={`tabular-nums ${tom}`}>{brl(saldo)}</strong>
      <span className="block text-xs text-texto-suave">{saldo >= 0 ? 'Crédito deste cliente. Usar em outro cliente só com aprovação da diretoria.' : 'A loja adiantou esse valor à fábrica.'}</span>
    </p>
  );
}

function Frete({ obra }: { readonly obra: Obra }) {
  const f = obra.frete;
  if (!f) return <p className="text-xs text-texto-suave">Frete ainda não contratado. Ele aparece aqui quando o pedido for despachado.</p>;
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
      <span className="flex items-center gap-1 font-medium"><Truck size={14} aria-hidden /> {f.transportadora}</span>
      <span className="text-texto-suave">saída {f.saida ? data(f.saida) : '—'}</span>
      <span className="text-texto-suave">previsão {data(f.previsao)}</span>
      <span className={f.chegada ? 'text-sucesso' : 'text-texto-suave'}>{f.chegada ? `chegou ${data(f.chegada)}` : 'a caminho'}</span>
    </p>
  );
}

export function PedidosFabrica({ obra }: { readonly obra: Obra }) {
  return (
    <Painel titulo="Fábrica e frete" acao={<span className="inline-flex items-center gap-1 text-xs text-texto-suave"><Factory size={13} aria-hidden /> {obra.pedidos.length} pedido{obra.pedidos.length === 1 ? '' : 's'}</span>}>
      <div className="flex flex-col gap-4">
        <BarraCobertura obra={obra} />
        {obra.pedidos.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead><tr className="border-b border-borda"><th className={TH}>Pedido</th><th className={TH}>Ambientes</th><th className={TH}>Situação</th><th className={TH}>Implantado</th><th className={`${TH} text-right`}>Custo</th></tr></thead>
              <tbody>
                {obra.pedidos.map((p) => (
                  <tr key={p.numero} className="border-b border-borda/60 last:border-0">
                    <td className="px-2 py-2 font-mono text-xs whitespace-nowrap">{p.numero}</td>
                    <td className="px-2 py-2">{p.ambientes.join(', ')}</td>
                    <td className="px-2 py-2">{ROTULO_PEDIDO[p.situacao]}{p.previsaoDespacho ? <span className="block text-xs text-texto-suave">despacho {data(p.previsaoDespacho)}</span> : null}</td>
                    <td className="px-2 py-2 text-texto-suave">{p.implantadoEm ? data(p.implantadoEm) : '—'}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{brl(p.custo)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="text-xs text-texto-suave">Nenhum pedido ainda. Um negócio pode ter vários pedidos (por ambiente, reposição ou entrada que chega depois).</p>}
        <SaldoFabrica obra={obra} />
        <Frete obra={obra} />
      </div>
    </Painel>
  );
}
