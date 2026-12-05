/**
 * DMC:    FTT-30-10-35-400A
 * Título: Comercial › Funil › Coluna de status dentro do workspace da etapa
 * BREX:   FTT-00-00-00-022A
 */
import type { CSSProperties } from 'react';
import { Lock } from 'lucide-react';
import { usePaginacaoLocal } from '@/lib/usePaginacao';
import { MostrarMais } from '@/components/ui';
import type { Cliente, Etapa, Negocio } from '../../00-base/schemas';
import { clienteDe } from '../../00-base/store';
import type { Faixa } from '../logic';
import { AvisoDeRecusa, classeDoAlvo, ListaComEspaco, useColunaAlvo } from './Arraste';
import { CartaoNegocio } from './CartaoNegocio';
import { PASTEL_ETAPA } from './ColunaFunil';
import { ContadorRolante } from './ContadorRolante';

const CARTOES_POR_VEZ = 20;

interface EstiloColuna extends CSSProperties {
  readonly '--col': number;
}

interface Props {
  readonly ordem: number;
  readonly etapa: Etapa;
  readonly faixa: Faixa;
  readonly negocios: readonly Negocio[];
  readonly clientes: readonly Cliente[];
  readonly autor: string;
  readonly abrir: (id: string) => string;
}

export function ColunaStatus({ ordem, etapa, faixa, negocios, clientes, autor, abrir }: Props) {
  const idAlvo = `faixa:${faixa.id}`;
  const { prender, ...alvo } = useColunaAlvo(idAlvo);
  const pastel = PASTEL_ETAPA[etapa];
  const { visiveis, restantes, mostrarMais } = usePaginacaoLocal(negocios, CARTOES_POR_VEZ);
  const estilo: EstiloColuna = { backgroundColor: `var(--clay-${pastel})`, '--col': ordem };
  const recebe = faixa.alvo.tipo !== 'nenhum';
  return (
    <section
      ref={prender}
      data-alvo={idAlvo}
      data-pag
      aria-label={`${faixa.rotulo}: ${negocios.length}`}
      style={estilo}
      className={`coluna-quadro ${classeDoAlvo(alvo)} flex min-w-0 flex-col gap-2.5 rounded-[1.75rem] p-2.5 shadow-[inset_0_2px_4px_rgb(255_255_255/0.7)]`}
    >
      <h2 title={recebe ? undefined : 'Muda sozinho, não por arraste.'} className="flex items-center justify-between gap-2 rounded-full bg-superficie/55 py-1.5 pr-1.5 pl-3 text-sm font-semibold">
        <span className="flex min-w-0 items-center gap-1.5"><span className="truncate">{faixa.rotulo}</span>{recebe ? null : <Lock size={11} aria-hidden className="shrink-0 opacity-50" />}</span>
        <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-superficie/80 px-1.5 text-xs"><ContadorRolante valor={negocios.length} /></span>
      </h2>
      <AvisoDeRecusa motivo={alvo.motivo} />
      {negocios.length === 0 && !alvo.emCima ? <p className="px-1 py-4 text-center text-xs text-texto-suave">{recebe ? 'Arraste um card para cá.' : 'Nenhum negócio aqui.'}</p> : null}
      <ListaComEspaco lista={visiveis} alvo={alvo} card={(n, escondido) => <CartaoNegocio negocio={n} cliente={clienteDe(clientes, n.clienteId)} autor={autor} abrir={abrir(n.id)} escondido={escondido} />} />
      <MostrarMais restantes={restantes} mostrarMais={mostrarMais} automatico={false} />
    </section>
  );
}
