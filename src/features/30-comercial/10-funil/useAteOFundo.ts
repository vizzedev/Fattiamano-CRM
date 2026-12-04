/**
 * DMC:    FTT-30-10-08-300A
 * Título: Comercial › Funil › Quadro de colunas que vai até o fim da tela
 * BREX:   FTT-00-00-00-022A
 *
 * Dá ao quadro a altura mínima que falta até o rodapé da janela: as colunas (que se esticam juntas)
 * terminam no fim da tela mesmo com poucos cards. Com muitos cards, o quadro cresce e a página rola.
 */
import { useLayoutEffect, type RefObject } from 'react';

const FOLGA = 16; // o respiro de baixo da área da página (py-4)

function escala(): number {
  const z = Number.parseFloat(getComputedStyle(document.documentElement).zoom);
  return Number.isFinite(z) && z > 0 ? z : 1;
}

/** Distância do topo da página em px do CSS, sem contar transformações (a página pode estar entrando). */
function topoNaPagina(el: HTMLElement): number {
  let y = 0;
  for (let atual: HTMLElement | null = el; atual; atual = atual.offsetParent instanceof HTMLElement ? atual.offsetParent : null) y += atual.offsetTop;
  return y;
}

export function useAteOFundo(quadro: RefObject<HTMLElement | null>, chave: unknown): void {
  useLayoutEffect(() => {
    const el = quadro.current;
    if (!el) return undefined;
    const medir = () => {
      el.style.setProperty('min-height', `${Math.max(0, window.innerHeight / escala() - topoNaPagina(el) - FOLGA)}px`);
    };
    medir();
    window.addEventListener('resize', medir);
    const acima = el.parentElement?.parentElement;
    const obs = typeof ResizeObserver === 'function' && acima ? new ResizeObserver(medir) : null;
    if (acima) obs?.observe(acima);
    return () => { window.removeEventListener('resize', medir); obs?.disconnect(); };
  }, [quadro, chave]);
}
