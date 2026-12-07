/**
 * DMC:    FTT-40-10-30-400A
 * Título: Pós-venda › Funil › Coluna da etapa, no mesmo desenho da coluna do funil comercial
 * BREX:   FTT-00-00-00-022A
 */
import type { CSSProperties, MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Clock, UserRound } from 'lucide-react';
import { AvisoDeRecusa, classeDoAlvo, ContadorRolante, ListaComEspaco, PILULA, useColunaAlvo } from '@/features/30-comercial';
import { RESPONSAVEL_ETAPA_POS, ROTULO_ETAPA_POS, SLA_ETAPA_POS, type EtapaPos, type Obra } from '../schemas';
import { CartaoObra } from './CartaoObra';

export type Pastel = 'lilas' | 'ceu' | 'pessego' | 'menta' | 'coral' | 'areia';

/** Cor de cada coluna: a mesma paleta clay do funil comercial. */
export const PASTEL_POS: Readonly<Record<EtapaPos, Pastel>> = {
  aguardando_entrada: 'coral', medicao: 'ceu', conferencia_pi: 'lilas', implantacao: 'pessego', producao: 'menta',
  frete: 'ceu', entrega: 'areia', montagem: 'pessego', vistoria: 'lilas', ajustes: 'coral', finalizado: 'menta',
};

interface EstiloComVars extends CSSProperties {
  readonly '--col': number;
  readonly '--col-cor': string;
  readonly '--col-cor-forte': string;
}

const prazo = (e: EtapaPos): string => (SLA_ETAPA_POS[e] > 0 ? `${SLA_ETAPA_POS[e]} dias` : 'sem prazo');

interface Props {
  readonly numero: number;
  readonly etapa: EtapaPos;
  readonly obras: readonly Obra[];
  readonly avancar: (id: string) => void;
  /** Endereço do workspace da etapa (com os filtros do funil). */
  readonly endereco: string;
  /** Abre o workspace a partir da pílula clicada (ela cresce até cobrir a página). */
  readonly abrir: (etapa: EtapaPos, pilula: HTMLElement) => void;
}

/** Clique simples abre com transição; com Ctrl, Cmd, Shift ou botão do meio, o navegador abre o link. */
function aoClicar(e: MouseEvent<HTMLAnchorElement>, abrir: (pilula: HTMLElement) => void): void {
  if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  abrir(e.currentTarget);
}

export function ColunaPos({ numero, etapa, obras, avancar, endereco, abrir }: Props) {
  const idAlvo = `etapa:${etapa}`;
  const { prender, ...alvo } = useColunaAlvo(idAlvo);
  const pastel = PASTEL_POS[etapa];
  const estilo: EstiloComVars = { '--col': numero - 1, '--col-cor': `var(--clay-${pastel})`, '--col-cor-forte': `var(--clay-${pastel}-forte)` };
  return (
    <div ref={prender} data-alvo={idAlvo} data-coluna={etapa} style={estilo}
      className={`coluna-quadro coluna-neutra ${classeDoAlvo(alvo)} relative flex w-68 shrink-0 flex-col gap-2.5 rounded-[1.75rem] p-2.5 shadow-[inset_0_2px_4px_rgb(255_255_255/0.7)]`}>
      <h2 className="text-sm font-semibold">
        <Link to={endereco} onClick={(e) => aoClicar(e, (el) => abrir(etapa, el))} title={`Abrir a etapa ${ROTULO_ETAPA_POS[etapa]}`}
          className={`cabeca-etapa flex items-center justify-between gap-2 py-2 pr-2 pl-3 ${PILULA}`}>
          <span className="flex min-w-0 items-center gap-1.5"><span className="text-[11px] opacity-60">{numero}</span><span className="truncate">{ROTULO_ETAPA_POS[etapa]}</span></span>
          <span className="flex items-center gap-1">
            <ChevronRight size={14} aria-hidden className="cabeca-etapa-seta opacity-0" />
            <span className="cabeca-etapa-conta flex h-6 min-w-6 items-center justify-center rounded-full bg-superficie/55 px-1.5 text-xs"><ContadorRolante valor={obras.length} /></span>
          </span>
        </Link>
      </h2>
      <p className="flex items-center gap-x-2.5 px-2 text-[11px] text-texto-suave">
        <span className="flex items-center gap-1" title={`Prazo da etapa: ${prazo(etapa)}`}><Clock size={11} aria-hidden /><span className="sr-only">Prazo:</span> {prazo(etapa)}</span>
        <span className="flex min-w-0 items-center gap-1" title="Quem cuida da etapa"><UserRound size={11} aria-hidden /> <span className="truncate">{RESPONSAVEL_ETAPA_POS[etapa]}</span></span>
      </p>
      <AvisoDeRecusa motivo={alvo.motivo} />
      {obras.length === 0 && !alvo.emCima ? <p className="px-1 py-4 text-center text-xs text-texto-suave">Arraste uma obra para cá.</p> : null}
      <ListaComEspaco lista={obras} alvo={alvo} card={(o, escondido) => <CartaoObra obra={o} avancar={avancar} escondido={escondido} />} />
    </div>
  );
}
