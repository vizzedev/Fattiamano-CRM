/**
 * DMC:    FTT-40-10-60-400A
 * Título: Pós-venda › Funil › Trilha do workspace da etapa ("← Funil do pós-venda / Etapa") e etapas vizinhas
 * BREX:   FTT-00-00-00-022A
 */
import type { MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { PILULA } from '@/features/30-comercial';
import { ETAPAS_POS, ROTULO_ETAPA_POS, type EtapaPos } from '../schemas';
import { PASTEL_POS } from './ColunaPos';

interface Props {
  readonly etapa: EtapaPos;
  readonly antes: EtapaPos | undefined;
  readonly depois: EtapaPos | undefined;
  readonly enderecoFunil: string;
  readonly enderecoEtapa: (e: EtapaPos) => string;
  readonly voltar: () => void;
  readonly irPara: (e: EtapaPos) => void;
}

/** Clique simples navega com transição; com tecla modificadora, o navegador abre o link. */
function simples(e: MouseEvent, fazer: () => void): void {
  if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  fazer();
}

const VIZINHA = 'clay flex h-9 items-center gap-1 rounded-full px-3 text-sm text-texto-suave transition-colors hover:text-texto';

export function TrilhaEtapaPos({ etapa, antes, depois, enderecoFunil, enderecoEtapa, voltar, irPara }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <nav aria-label="Caminho" className="flex min-w-0 items-center gap-2">
        <Link to={enderecoFunil} onClick={(e) => simples(e, voltar)} className="flex shrink-0 items-center gap-1 rounded-full px-1 text-sm text-texto-suave hover:text-texto">
          <ArrowLeft size={14} aria-hidden /> Funil do pós-venda
        </Link>
        <span aria-hidden className="text-texto-suave">/</span>
        <h1 data-pilula-etapa data-pag style={{ backgroundColor: `var(--clay-${PASTEL_POS[etapa]}-forte)` }} className={`flex min-w-0 items-center gap-1.5 py-1.5 pr-4 pl-3 text-base font-semibold ${PILULA}`}>
          <span className="text-xs opacity-60">{ETAPAS_POS.indexOf(etapa) + 1}/{ETAPAS_POS.length}</span>
          <span className="truncate">{ROTULO_ETAPA_POS[etapa]}</span>
        </h1>
      </nav>
      <div className="ml-auto flex gap-2">
        {antes ? <Link to={enderecoEtapa(antes)} onClick={(e) => simples(e, () => irPara(antes))} className={VIZINHA} title={`Etapa anterior: ${ROTULO_ETAPA_POS[antes]} (seta ←)`} data-pag><ChevronLeft size={14} aria-hidden /> <span className="max-sm:sr-only">{ROTULO_ETAPA_POS[antes]}</span></Link> : null}
        {depois ? <Link to={enderecoEtapa(depois)} onClick={(e) => simples(e, () => irPara(depois))} className={VIZINHA} title={`Próxima etapa: ${ROTULO_ETAPA_POS[depois]} (seta →)`} data-pag><span className="max-sm:sr-only">{ROTULO_ETAPA_POS[depois]}</span> <ChevronRight size={14} aria-hidden /></Link> : null}
      </div>
    </div>
  );
}
