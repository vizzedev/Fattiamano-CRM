/**
 * DMC:    FTT-40-10-70-400A
 * Título: Pós-venda › Funil › Coluna de status dentro do workspace da etapa, no desenho do comercial
 * BREX:   FTT-00-00-00-022A
 */
import type { CSSProperties } from 'react';
import { AvisoDeRecusa, classeDoAlvo, ContadorRolante, ListaComEspaco, useColunaAlvo } from '@/features/30-comercial';
import type { FaixaPos } from '../faixas';
import type { EtapaPos, Obra } from '../schemas';
import { CartaoObra } from './CartaoObra';
import { PASTEL_POS } from './ColunaPos';

interface EstiloColuna extends CSSProperties {
  readonly '--col': number;
}

interface Props {
  readonly ordem: number;
  readonly etapa: EtapaPos;
  readonly faixa: FaixaPos;
  readonly obras: readonly Obra[];
  readonly avancar: (id: string) => void;
}

export function ColunaStatusPos({ ordem, etapa, faixa, obras, avancar }: Props) {
  const idAlvo = `faixa:${faixa.id}`;
  const { prender, ...alvo } = useColunaAlvo(idAlvo);
  const estilo: EstiloColuna = { backgroundColor: `var(--clay-${PASTEL_POS[etapa]})`, '--col': ordem };
  return (
    <section ref={prender} data-alvo={idAlvo} data-pag aria-label={`${faixa.rotulo}: ${obras.length}`} style={estilo}
      className={`coluna-quadro ${classeDoAlvo(alvo)} flex min-w-0 flex-col gap-2.5 rounded-[1.75rem] p-2.5 shadow-[inset_0_2px_4px_rgb(255_255_255/0.7)]`}>
      <h2 className="flex items-center justify-between gap-2 rounded-full bg-superficie/55 py-1.5 pr-1.5 pl-3 text-sm font-semibold">
        <span className="truncate">{faixa.rotulo}</span>
        <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-superficie/80 px-1.5 text-xs"><ContadorRolante valor={obras.length} /></span>
      </h2>
      <AvisoDeRecusa motivo={alvo.motivo} />
      {obras.length === 0 && !alvo.emCima ? <p className="px-1 py-4 text-center text-xs text-texto-suave">Arraste uma obra para cá.</p> : null}
      <ListaComEspaco lista={obras} alvo={alvo} card={(o, escondido) => <CartaoObra obra={o} avancar={avancar} escondido={escondido} />} />
    </section>
  );
}
