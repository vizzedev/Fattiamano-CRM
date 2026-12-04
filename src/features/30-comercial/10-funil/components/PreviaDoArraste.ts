/**
 * DMC:    FTT-30-10-18-400A
 * Título: Comercial › Funil › Card solto fica no destino até a mudança valer (e volta voando se não valer)
 * BREX:   FTT-00-00-00-022A
 *
 * Ao soltar um card em outra coluna, ele já aparece onde foi solto, antes da confirmação e de qualquer
 * janela que a mudança peça (agendar, assinar). Se a pessoa cancela, o card faz o caminho de volta,
 * do destino até a coluna de onde saiu. Se a mudança vale, ele simplesmente continua onde está.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

export interface Previa {
  readonly id: string;
  /** Coluna de onde o card saiu. */
  readonly de: string;
  /** Coluna em que ele foi solto. */
  readonly alvo: string;
  readonly indice: number;
}

const VOO_MS = 620;
const CONFERIR_MS = 180;

const menosMovimento = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function escala(): number {
  const z = Number.parseFloat(getComputedStyle(document.documentElement).zoom);
  return Number.isFinite(z) && z > 0 ? z : 1;
}

const cardNaTela = (id: string): HTMLElement | null => document.querySelector<HTMLElement>(`[data-cartao="${CSS.escape(id)}"]`);

/** Em que coluna o card aparece agora: a do arraste, enquanto a mudança não vale; senão a dele. */
export function colunaComPrevia(id: string, natural: string, previa: Previa | null): string {
  return previa?.id === id ? previa.alvo : natural;
}

/**
 * Uma cópia do card sai de onde ele estava (`antes`) e pousa no lugar novo, por cima de tudo (as
 * colunas cortam o que passa da borda delas). O card de verdade fica escondido durante o voo.
 */
function voar(id: string, antes: DOMRect): void {
  const el = cardNaTela(id);
  if (!el || menosMovimento()) return;
  const depois = el.getBoundingClientRect();
  const z = escala();
  const copia = el.cloneNode(true);
  if (!(copia instanceof HTMLElement)) return;
  copia.removeAttribute('data-cartao');
  copia.setAttribute('aria-hidden', 'true');
  copia.classList.remove('cartao-pousou');
  Object.assign(copia.style, {
    position: 'fixed', left: `${antes.left / z}px`, top: `${antes.top / z}px`, width: `${antes.width / z}px`, height: `${antes.height / z}px`,
    margin: '0', zIndex: '70', pointerEvents: 'none', animation: 'none',
  });
  document.body.append(copia);
  el.style.visibility = 'hidden';
  const dx = (depois.left - antes.left) / z;
  const dy = (depois.top - antes.top) / z;
  const voo = copia.animate([
    { transform: 'translate(0, 0) rotate(0deg) scale(1)', boxShadow: '0 4px 10px -6px rgb(56 61 75 / 0.3)' },
    { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 14}px) rotate(-1.5deg) scale(1.03)`, boxShadow: '0 28px 48px -16px rgb(56 61 75 / 0.45)', offset: 0.4 },
    { transform: `translate(${dx}px, ${dy}px) rotate(0deg) scale(1)`, boxShadow: '0 4px 10px -6px rgb(56 61 75 / 0.3)' },
  ], { duration: VOO_MS, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  const pousar = () => { copia.remove(); el.style.visibility = ''; };
  voo.onfinish = pousar;
  voo.oncancel = pousar;
}

/**
 * Guarda o card no destino. `devolver` leva de volta (com o voo). `aguardar`, chamado depois de
 * pedir a mudança, solta a prévia quando o card muda de coluna de verdade; se ele continua na de
 * origem e não há janela aberta (a pessoa desistiu na janela de agendar, por exemplo), devolve.
 */
export function usePrevia(colunaDe: (id: string) => string) {
  const [previa, setPrevia] = useState<Previa | null>(null);
  const coluna = useRef(colunaDe);
  const vigia = useRef<number | undefined>(undefined);
  useEffect(() => { coluna.current = colunaDe; });
  useEffect(() => () => clearInterval(vigia.current), []);
  const devolver = useCallback((p: Previa) => {
    clearInterval(vigia.current);
    const antes = cardNaTela(p.id)?.getBoundingClientRect();
    flushSync(() => setPrevia(null));
    if (antes) voar(p.id, antes);
  }, []);
  const aguardar = useCallback((p: Previa) => {
    clearInterval(vigia.current);
    vigia.current = window.setInterval(() => {
      if (coluna.current(p.id) !== p.de) { clearInterval(vigia.current); setPrevia(null); return; }
      if (!document.querySelector('dialog[open]')) devolver(p);
    }, CONFERIR_MS);
  }, [devolver]);
  return { previa, mostrar: setPrevia, devolver, aguardar };
}
