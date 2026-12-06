/**
 * DMC:    FTT-40-10-10-400A
 * Título: Pós-venda › Funil › Quadro do pós-venda por etapa (fase 0, dados de exemplo)
 * BREX:   FTT-00-00-00-022A
 */
import type { CSSProperties } from 'react';
import { Clock, UserRound } from 'lucide-react';
import { brlCurto } from '@/lib/formato';
import { obrasDaEtapa, parada } from '../logic';
import { ETAPAS_POS, RESPONSAVEL_ETAPA_POS, ROTULO_ETAPA_POS, type EtapaPos, type Obra } from '../schemas';
import { useObras } from '../store';
import { AvisoExemplo } from './AvisoExemplo';
import { CartaoObra } from './CartaoObra';

const PASTEIS = ['lilas', 'ceu', 'pessego', 'menta', 'coral', 'areia'] as const;

const PILULA = 'rounded-full shadow-[0_6px_14px_-6px_rgb(56_61_75/0.3),inset_0_2px_3px_rgb(255_255_255/0.6),inset_0_-2px_4px_rgb(56_61_75/0.08)]';

interface EstiloColuna extends CSSProperties {
  readonly '--col-cor': string;
  readonly '--col-cor-forte': string;
}

function Coluna({ numero, etapa, obras }: { readonly numero: number; readonly etapa: EtapaPos; readonly obras: readonly Obra[] }) {
  const pastel = PASTEIS[(numero - 1) % PASTEIS.length] ?? 'areia';
  const estilo: EstiloColuna = { '--col-cor': `var(--clay-${pastel})`, '--col-cor-forte': `var(--clay-${pastel}-forte)` };
  return (
    <section style={estilo} aria-label={ROTULO_ETAPA_POS[etapa]} className="coluna-neutra relative flex w-68 shrink-0 flex-col gap-2.5 rounded-[1.75rem] p-2.5 shadow-[inset_0_2px_4px_rgb(255_255_255/0.7)]">
      <h2 className={`flex items-center justify-between gap-2 bg-(--col-cor-forte) py-2 pr-2 pl-3 text-sm font-semibold ${PILULA}`}>
        <span className="flex min-w-0 items-center gap-1.5"><span className="text-[11px] opacity-60">{numero}</span><span className="truncate">{ROTULO_ETAPA_POS[etapa]}</span></span>
        <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-superficie/55 px-1.5 text-xs">{obras.length}</span>
      </h2>
      <p className="flex items-center gap-1 px-2 text-[11px] text-texto-suave"><UserRound size={11} aria-hidden /> {RESPONSAVEL_ETAPA_POS[etapa]}</p>
      {obras.length === 0 ? <p className="px-1 py-4 text-center text-xs text-texto-suave">Nenhuma obra nesta etapa.</p> : null}
      {obras.map((o) => <CartaoObra key={o.id} obra={o} />)}
    </section>
  );
}

export function TelaFunilPos() {
  const obras = useObras();
  const ativas = obras.filter((o) => o.etapa !== 'finalizado');
  const paradas = ativas.filter(parada).length;
  const total = ativas.reduce((s, o) => s + o.valorContrato, 0);
  return (
    <section className="flex flex-col gap-4">
      <AvisoExemplo>O negócio entra aqui sozinho quando o contrato é assinado. Clique numa obra para ver pedidos, frete, montagem e entrega.</AvisoExemplo>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-texto-suave">
        <span><strong className="text-texto">{ativas.length}</strong> obras em andamento</span>
        <span><strong className="text-texto">{brlCurto(total)}</strong> em contratos</span>
        {paradas > 0 ? <span className="flex items-center gap-1 text-alerta"><Clock size={13} aria-hidden /> {paradas} parada{paradas === 1 ? '' : 's'} há mais de 7 dias</span> : null}
      </p>
      <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-3">
        {ETAPAS_POS.map((e, i) => <Coluna key={e} numero={i + 1} etapa={e} obras={obrasDaEtapa(obras, e)} />)}
      </div>
    </section>
  );
}
