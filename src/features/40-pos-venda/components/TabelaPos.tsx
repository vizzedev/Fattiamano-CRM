/**
 * DMC:    FTT-40-10-40-400A
 * Título: Pós-venda › Funil › Visão em tabela das obras, no mesmo desenho da tabela do funil comercial
 * BREX:   FTT-00-00-00-022A
 */
import { Link, useLocation } from 'react-router-dom';
import { Eye } from 'lucide-react';
import { brl } from '@/lib/formato';
import { ETAPAS_POS, PROXIMO_PASSO_POS, ROTULO_ETAPA_POS, SLA_ETAPA_POS, type EtapaPos, type Obra } from '../schemas';
import { quemCuida, situacaoDaObra, TOM_SITUACAO } from './situacao';

const TH = 'px-3 py-3 text-left text-[11px] font-semibold tracking-wide text-texto-suave uppercase';
const TD = 'px-3 py-3 align-top';

interface Props {
  readonly obras: readonly Obra[];
  readonly mover: (id: string, etapa: EtapaPos) => void;
}

function Linha({ o, mover }: { readonly o: Obra; readonly mover: Props['mover'] }) {
  const s = situacaoDaObra(o);
  const abrir = `/pos-venda/obras/${o.id}`;
  const { pathname, search } = useLocation();
  const de = { de: `${pathname}${search}` };
  return (
    <tr className="border-t border-borda">
      <td className={TD}>
        <p className="text-[11px] text-texto-suave"><span className="font-mono">{o.codigo}</span> · Planejados</p>
        <Link to={abrir} state={de} className="font-semibold hover:text-primaria">{o.cliente}</Link>
        <p className="text-xs text-texto-suave">{o.cidade} · Vendedor(a): {o.vendedora}</p>
      </td>
      <td className={TD}>
        <p className="text-[11px] font-semibold text-texto-suave">{ETAPAS_POS.indexOf(o.etapa) + 1}/{ETAPAS_POS.length} · {o.diasNaEtapa} de {SLA_ETAPA_POS[o.etapa]} dias</p>
        <select aria-label={`Etapa de ${o.cliente}`} value={o.etapa} onChange={(e) => { const v = ETAPAS_POS.find((x) => x === e.currentTarget.value); if (v) mover(o.id, v); }} className="mt-1 h-9 clay-campo rounded-xl px-2 text-sm">
          {ETAPAS_POS.map((e, i) => <option key={e} value={e}>{i + 1}. {ROTULO_ETAPA_POS[e]}</option>)}
        </select>
      </td>
      <td className={`${TD} font-semibold tabular-nums`}>{brl(o.valorContrato)}</td>
      <td className={TD}><p className="text-sm">{PROXIMO_PASSO_POS[o.etapa] ?? '—'}</p><p className="text-xs text-texto-suave">{quemCuida(o)}</p></td>
      <td className={TD}><span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${TOM_SITUACAO[s.tom]}`}>{s.texto}</span></td>
      <td className={TD}><Link to={abrir} state={de} aria-label="Abrir obra" title="Abrir obra" className="inline-flex rounded-md p-1.5 text-texto-suave hover:bg-borda/60"><Eye size={16} aria-hidden /></Link></td>
    </tr>
  );
}

export function TabelaPos({ obras, mover }: Props) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold tracking-wide uppercase">Visão em tabela das obras</h2>
      <p className="text-sm text-texto-suave">Exibindo {obras.length} {obras.length === 1 ? 'obra' : 'obras'}.</p>
      <div className="deslizar-x relative overflow-x-auto clay rounded-3xl">
        <table className="w-full min-w-[52rem] text-sm">
          <thead className="bg-borda/25"><tr><th className={TH}>Código e obra</th><th className={TH}>Etapa</th><th className={TH}>Contrato</th><th className={TH}>Próximo passo</th><th className={TH}>Situação</th><th className={TH}>Ações</th></tr></thead>
          <tbody className="cascata">{obras.map((o) => <Linha key={o.id} o={o} mover={mover} />)}</tbody>
        </table>
      </div>
    </section>
  );
}
