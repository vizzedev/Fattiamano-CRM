/**
 * DMC:    FTT-30-10-09-300A
 * Título: Comercial › Funil › Andar de lado no quadro: Shift + rolagem e arrastar o fundo com o mouse
 * BREX:   FTT-00-00-00-022A
 *
 * A rolagem suave da página (Lenis) segura a roda do mouse, então o Shift + roda não chegava ao
 * quadro. Aqui o quadro recebe a roda com Shift (e o movimento lateral do touchpad) e anda de lado
 * com inércia. Segurar o botão num lugar vazio do quadro (fora dos cards e botões) e arrastar também
 * anda de lado, e ao soltar o quadro segue um pouco no embalo. No toque, a rolagem nativa já faz isso.
 */
import { useEffect, type RefObject } from 'react';

const INTERATIVO = '[data-cartao], a, button, input, select, textarea, label, [role="menu"], [role="dialog"]';
const SUAVE = 0.22;
const ATRITO = 0.94;

const menosMovimento = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function escala(): number {
  const z = Number.parseFloat(getComputedStyle(document.documentElement).zoom);
  return Number.isFinite(z) && z > 0 ? z : 1;
}

/** Leva o quadro até `alvo` aos poucos (sem brigar com o scroll-behavior suave do CSS). */
function criarMotor(el: HTMLElement) {
  let alvo = el.scrollLeft;
  let quadro = 0;
  const limite = () => Math.max(0, el.scrollWidth - el.clientWidth);
  const ir = (x: number) => el.scrollTo({ left: x, behavior: 'instant' });
  const passo = () => {
    const falta = alvo - el.scrollLeft;
    if (Math.abs(falta) < 0.5) { ir(alvo); quadro = 0; return; }
    ir(el.scrollLeft + falta * SUAVE);
    quadro = requestAnimationFrame(passo);
  };
  return {
    empurrar(dx: number) {
      if (quadro === 0) alvo = el.scrollLeft;
      alvo = Math.min(limite(), Math.max(0, alvo + dx));
      if (menosMovimento()) { ir(alvo); return; }
      if (quadro === 0) quadro = requestAnimationFrame(passo);
    },
    parar() { cancelAnimationFrame(quadro); quadro = 0; alvo = el.scrollLeft; },
    ir,
  };
}

type Motor = ReturnType<typeof criarMotor>;

/** Shift + roda (mouse) e o lado do touchpad viram rolagem lateral do quadro. */
function ouvirRoda(el: HTMLElement, motor: Motor): () => void {
  const roda = (e: WheelEvent) => {
    const unidade = e.deltaMode === 1 ? 16 : 1;
    const lateral = e.shiftKey ? (e.deltaY || e.deltaX) : Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
    if (lateral === 0 || el.scrollWidth <= el.clientWidth) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.shiftKey) motor.empurrar(lateral * unidade);
    else { motor.parar(); motor.ir(el.scrollLeft + lateral * unidade); }
  };
  el.addEventListener('wheel', roda, { passive: false });
  return () => el.removeEventListener('wheel', roda);
}

/** Arrastar o fundo do quadro com o mouse; ao soltar, segue no embalo e vai parando. */
function ouvirArraste(el: HTMLElement, motor: Motor): () => void {
  let inicio: { x: number; esquerda: number; id: number } | null = null;
  let ultimo = { x: 0, t: 0, v: 0 };
  let embalo = 0;
  const baixo = (e: PointerEvent) => {
    if (e.button !== 0 || e.pointerType !== 'mouse' || el.scrollWidth <= el.clientWidth) return;
    if (!(e.target instanceof Element) || e.target.closest(INTERATIVO)) return;
    cancelAnimationFrame(embalo);
    motor.parar();
    inicio = { x: e.clientX, esquerda: el.scrollLeft, id: e.pointerId };
    ultimo = { x: e.clientX, t: performance.now(), v: 0 };
    el.setPointerCapture(e.pointerId);
    el.setAttribute('data-arrastando-quadro', '');
    e.preventDefault();
  };
  const mover = (e: PointerEvent) => {
    if (!inicio || e.pointerId !== inicio.id) return;
    const z = escala();
    motor.ir(inicio.esquerda - (e.clientX - inicio.x) / z);
    const agora = performance.now();
    const dt = Math.max(1, agora - ultimo.t);
    ultimo = { x: e.clientX, t: agora, v: (0.8 * (e.clientX - ultimo.x)) / z / dt + 0.2 * ultimo.v };
  };
  const soltar = (e: PointerEvent) => {
    if (!inicio || e.pointerId !== inicio.id) return;
    inicio = null;
    el.removeAttribute('data-arrastando-quadro');
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    if (menosMovimento() || performance.now() - ultimo.t > 80) return;
    let v = -ultimo.v * 16;
    const seguir = () => {
      if (Math.abs(v) < 0.4) return;
      motor.ir(el.scrollLeft + v);
      v *= ATRITO;
      embalo = requestAnimationFrame(seguir);
    };
    embalo = requestAnimationFrame(seguir);
  };
  // O pointerdown não impede a seleção de texto do navegador; o mousedown sim.
  const semSelecao = (e: MouseEvent) => { if (inicio) e.preventDefault(); };
  el.addEventListener('pointerdown', baixo);
  el.addEventListener('mousedown', semSelecao);
  el.addEventListener('pointermove', mover);
  el.addEventListener('pointerup', soltar);
  el.addEventListener('pointercancel', soltar);
  return () => {
    cancelAnimationFrame(embalo);
    el.removeEventListener('pointerdown', baixo);
    el.removeEventListener('mousedown', semSelecao);
    el.removeEventListener('pointermove', mover);
    el.removeEventListener('pointerup', soltar);
    el.removeEventListener('pointercancel', soltar);
  };
}

/** Liga a roda com Shift e o arraste do fundo no quadro (funil ou workspace). */
export function useRolarQuadro(quadro: RefObject<HTMLElement | null>, chave: string): void {
  useEffect(() => {
    const el = quadro.current;
    if (!el) return undefined;
    const motor = criarMotor(el);
    const tirarRoda = ouvirRoda(el, motor);
    const tirarArraste = ouvirArraste(el, motor);
    return () => { motor.parar(); tirarRoda(); tirarArraste(); };
  }, [quadro, chave]);
}
