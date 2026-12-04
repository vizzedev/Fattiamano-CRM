/**
 * DMC:    FTT-00-00-60-410A
 * Título: Núcleo › Carregamento › Rolagem suave com inércia (roda do mouse) e volta ao topo ao trocar de página
 * BREX:   FTT-00-00-00-022A
 *
 * Só no computador (mouse ou touchpad): no celular a rolagem nativa já tem inércia.
 * Desligada para quem pede menos movimento no sistema. Áreas com rolagem própria (menu,
 * colunas do funil, tabelas, diálogos) continuam rolando por conta própria.
 * A biblioteca (Lenis) é baixada depois que a tela abre, fora do caminho do primeiro desenho.
 */
import type Lenis from 'lenis';

let instancia: Lenis | null = null;

const querMenosMovimento = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const temMouse = (): boolean => window.matchMedia('(pointer: fine)').matches;

/** Diálogos, campos de texto longos e listas de opção não entram na rolagem suave. */
function fica(no: HTMLElement): boolean {
  return no.closest('[role="dialog"], textarea, select, [data-lenis-prevent]') !== null;
}

export async function ligarRolagemSuave(): Promise<void> {
  if (instancia || querMenosMovimento() || !temMouse()) return;
  const { default: LenisClasse } = await import('lenis');
  if (instancia) return;
  instancia = new LenisClasse({ lerp: 0.11, wheelMultiplier: 1, smoothWheel: true, allowNestedScroll: true, anchors: true, stopInertiaOnNavigate: true, autoRaf: true, prevent: fica });
}

export function desligarRolagemSuave(): void {
  instancia?.destroy();
  instancia = null;
}

/** Página nova começa do topo, sem animar a subida (a própria página entra com movimento). */
export function voltarAoTopo(): void {
  if (instancia) instancia.scrollTo(0, { immediate: true, force: true });
  else window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
}

/** Volta a página a uma altura guardada (ao voltar para uma tela), sem animar. */
export function rolarPara(top: number): void {
  if (instancia) instancia.scrollTo(top, { immediate: true, force: true });
  else window.scrollTo({ top, left: 0, behavior: 'instant' });
}
