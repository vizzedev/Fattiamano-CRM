/**
 * DMC:    FTT-30-10-25-400A
 * Título: Comercial › Funil › Trilha do workspace ("← Funil comercial / Etapa") e atalho para as etapas vizinhas
 * BREX:   FTT-00-00-00-022A
 */
import type { CSSProperties, MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { ROTULO_ETAPA, type Etapa } from '../../00-base/schemas';
import { PASTEL_ETAPA, PILULA } from './ColunaFunil';

interface EstiloPilula extends CSSProperties {
  readonly '--vt': string;
}

interface Props {
  readonly etapa: Etapa;
  readonly numero: number;
  readonly total: number;
  readonly antes: Etapa | undefined;
  readonly depois: Etapa | undefined;
  /** Endereço do funil e de cada etapa, com o contexto (funil, pessoa, visão). */
  readonly enderecoFunil: string;
  readonly enderecoEtapa: (e: Etapa) => string;
  readonly voltar: () => void;
  readonly irPara: (e: Etapa) => void;
}

/** Clique simples navega com transição; com tecla modificadora, o navegador abre o link. */
function simples(e: MouseEvent, fazer: () => void): void {
  if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  fazer();
}

const VIZINHA = 'clay flex h-9 items-center gap-1 rounded-full px-3 text-sm text-texto-suave transition-colors hover:text-texto';

export function TrilhaEtapa({ etapa, numero, total, antes, depois, enderecoFunil, enderecoEtapa, voltar, irPara }: Props) {
  const pilula: EstiloPilula = { backgroundColor: `var(--clay-${PASTEL_ETAPA[etapa]}-forte)`, '--vt': `etapa-${etapa}` };
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <nav aria-label="Caminho" className="flex min-w-0 items-center gap-2">
        <Link to={enderecoFunil} onClick={(e) => simples(e, voltar)} className="flex shrink-0 items-center gap-1 rounded-full px-1 text-sm text-texto-suave hover:text-texto">
          <ArrowLeft size={14} aria-hidden /> Funil comercial
        </Link>
        <span aria-hidden className="text-texto-suave">/</span>
        <h1 style={pilula} className={`vt flex min-w-0 items-center gap-1.5 py-1.5 pr-4 pl-3 text-base font-semibold ${PILULA}`}>
          <span className="text-xs opacity-60">{numero}/{total}</span>
          <span className="truncate">{ROTULO_ETAPA[etapa]}</span>
        </h1>
      </nav>
      <div className="ml-auto flex gap-2">
        {antes ? <Link to={enderecoEtapa(antes)} onClick={(e) => simples(e, () => irPara(antes))} className={VIZINHA} title={`Etapa anterior: ${ROTULO_ETAPA[antes]}`}><ChevronLeft size={14} aria-hidden /> <span className="max-sm:sr-only">{ROTULO_ETAPA[antes]}</span></Link> : null}
        {depois ? <Link to={enderecoEtapa(depois)} onClick={(e) => simples(e, () => irPara(depois))} className={VIZINHA} title={`Próxima etapa: ${ROTULO_ETAPA[depois]}`}><span className="max-sm:sr-only">{ROTULO_ETAPA[depois]}</span> <ChevronRight size={14} aria-hidden /></Link> : null}
      </div>
    </div>
  );
}
