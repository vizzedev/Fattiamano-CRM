/**
 * DMC:    FTT-30-10-07-300A
 * Título: Comercial › Funil › Movimento entre o funil e o workspace da etapa, e entre workspaces
 * BREX:   FTT-00-00-00-022A
 *
 * Abrir: a pílula do cabeçalho cresce até engolir a página, na cor da etapa; o workspace surge por
 * baixo enquanto a cor some. Voltar: o workspace afunda na cor da etapa, que encolhe de volta até o
 * cabeçalho da coluna no funil. Entre workspaces: a página sai para um lado e a outra entra pelo outro.
 * Com "menos movimento" ligado no sistema, a tela só troca.
 */
import { useState } from 'react';
import { flushSync } from 'react-dom';

const ESPERA_MAX_MS = 1500;
const MARGEM = 12;
const RAIO_PAGINA = '28px';
const CRESCER = 'cubic-bezier(0.7, 0, 0.2, 1)';
const MOMENTO = 'cubic-bezier(0.16, 1, 0.3, 1)';

/** Sentido da paginação: 1 = próxima etapa (vem da direita), -1 = anterior (vem da esquerda). */
export type Sentido = 1 | -1;

function menosMovimento(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches || typeof document.body.animate !== 'function';
}

/** Escala da tela (zoom no html): medidas da tela viram px do CSS dividindo por ela. */
function escala(): number {
  const z = Number.parseFloat(getComputedStyle(document.documentElement).zoom);
  return Number.isFinite(z) && z > 0 ? z : 1;
}

function esperarElemento(seletor: string): Promise<HTMLElement | null> {
  const fim = performance.now() + ESPERA_MAX_MS;
  return new Promise((resolver) => {
    const olhar = () => {
      const el = document.querySelector<HTMLElement>(seletor);
      if (el !== null || performance.now() > fim) resolver(el);
      else setTimeout(olhar, 16);
    };
    olhar();
  });
}

function quadros(n: number): Promise<void> {
  return new Promise((resolver) => {
    const um = (resta: number) => { if (resta <= 0) resolver(); else requestAnimationFrame(() => um(resta - 1)); };
    um(n);
  });
}

/** Área da página ao lado do menu (ou abaixo da barra, no celular), em px da tela. */
function areaDaPagina(): DOMRect {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const menu = document.querySelector('.lm-menu')?.getBoundingClientRect();
  const lateral = menu !== undefined && menu.width < w * 0.6;
  const esquerda = lateral ? menu.right + MARGEM : MARGEM;
  const topo = !lateral && menu !== undefined ? Math.max(menu.bottom, 0) + MARGEM : MARGEM;
  return new DOMRect(esquerda, topo, w - esquerda - MARGEM, h - topo - MARGEM);
}

/** Recorte (clip-path) que deixa ver só o retângulo `r` dentro da área, com cantos `raio`. */
function recorte(r: DOMRect, area: DOMRect, raio: string): string {
  const z = escala();
  const t = Math.max(0, r.top - area.top) / z;
  const d = Math.max(0, area.right - r.right) / z;
  const b = Math.max(0, area.bottom - r.bottom) / z;
  const e = Math.max(0, r.left - area.left) / z;
  return `inset(${t}px ${d}px ${b}px ${e}px round ${raio})`;
}

/** Véu na cor da etapa, do tamanho da área da página, por cima do conteúdo (abaixo de diálogos). */
function criarVeu(area: DOMRect, cor: string): HTMLDivElement {
  const z = escala();
  const veu = document.createElement('div');
  veu.setAttribute('aria-hidden', 'true');
  veu.dataset.veuEtapa = '';
  Object.assign(veu.style, {
    position: 'fixed', left: `${area.left / z}px`, top: `${area.top / z}px`, width: `${area.width / z}px`, height: `${area.height / z}px`,
    background: cor, borderRadius: RAIO_PAGINA, zIndex: '45', pointerEvents: 'none', willChange: 'clip-path, opacity',
    boxShadow: 'inset 0 2px 4px rgb(255 255 255 / 0.5)',
  });
  document.body.append(veu);
  return veu;
}

const raioDe = (r: DOMRect) => `${r.height / 2 / escala()}px`;

let ocupado = false;

/** Abre o workspace: a pílula `cabeca` cresce até cobrir a página e o workspace aparece por baixo. */
export async function abrirEtapa(cabeca: HTMLElement, navegar: () => void): Promise<void> {
  if (ocupado) return;
  if (menosMovimento()) { navegar(); return; }
  ocupado = true;
  const area = areaDaPagina();
  const p = cabeca.getBoundingClientRect();
  // A cor da etapa (a coluna pode estar neutra ou no meio da transição de cor do hover).
  const estilo = getComputedStyle(cabeca);
  const veu = criarVeu(area, estilo.getPropertyValue('--col-cor-forte').trim() || estilo.backgroundColor);
  try {
    document.querySelector('[data-funil]')?.animate([{ opacity: 1, transform: 'none' }, { opacity: 0.2, transform: 'scale(0.98)' }], { duration: 380, easing: 'ease-in', fill: 'forwards' });
    await veu.animate([{ clipPath: recorte(p, area, raioDe(p)) }, { clipPath: `inset(0px round ${RAIO_PAGINA})` }], { duration: 520, easing: CRESCER, fill: 'forwards' }).finished;
    flushSync(navegar);
    window.scrollTo(0, 0);
    await esperarElemento('[data-workspace]');
    await veu.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-out', fill: 'forwards' }).finished;
  } finally {
    veu.remove();
    ocupado = false;
  }
}

/** Traz a coluna da etapa para dentro do quadro do funil (rolagem lateral), se estiver fora. */
function mostrarColuna(cabeca: HTMLElement): void {
  const r = cabeca.getBoundingClientRect();
  if (r.left < 0 || r.right > window.innerWidth || r.top < 0 || r.bottom > window.innerHeight) cabeca.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

/** Volta ao funil: o workspace afunda na cor da etapa, que encolhe até o cabeçalho da coluna. */
export async function fecharEtapa(etapa: string, navegar: () => void): Promise<void> {
  if (ocupado) return;
  const pilula = document.querySelector<HTMLElement>('[data-pilula-etapa]');
  if (menosMovimento() || pilula === null) { navegar(); return; }
  ocupado = true;
  const raiz = document.documentElement;
  const area = areaDaPagina();
  const veu = criarVeu(area, getComputedStyle(pilula).backgroundColor);
  try {
    document.querySelector('[data-workspace]')?.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(12px) scale(0.985)' }], { duration: 240, easing: 'ease-in', fill: 'forwards' });
    await veu.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out', fill: 'forwards' }).finished;
    raiz.dataset.veu = 'fechar';
    flushSync(navegar);
    const cabeca = await esperarElemento(`[data-coluna="${etapa}"] .cabeca-etapa`);
    await quadros(2);
    if (cabeca === null) return;
    mostrarColuna(cabeca);
    const p = cabeca.getBoundingClientRect();
    document.querySelector('[data-funil]')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 120, easing: 'ease-out', fill: 'backwards' });
    await veu.animate([{ clipPath: `inset(0px round ${RAIO_PAGINA})` }, { clipPath: recorte(p, area, raioDe(p)) }], { duration: 560, easing: CRESCER, fill: 'forwards' }).finished;
    cabeca.animate([{ transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 420, easing: MOMENTO });
    await veu.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-out', fill: 'forwards' }).finished;
  } finally {
    veu.remove();
    delete raiz.dataset.veu;
    ocupado = false;
  }
}

/** Blocos que andam na paginação: os marcados com data-pag e os cards dentro deles. */
function blocosDaPagina(raiz: HTMLElement): HTMLElement[] {
  return [...raiz.querySelectorAll<HTMLElement>('[data-pag]')];
}

/** A página atual sai para o lado oposto ao destino. */
export async function sairDaPagina(raiz: HTMLElement | null, sentido: Sentido): Promise<void> {
  if (raiz === null || menosMovimento()) return;
  raiz.setAttribute('data-paginando', '');
  const animacoes = blocosDaPagina(raiz).map((el, i) => el.animate(
    [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translate3d(${-sentido * 48}px, 0, 0)` }],
    { duration: 200, delay: Math.min(i, 6) * 18, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' },
  ));
  await Promise.all(animacoes.map((a) => a.finished.catch(() => undefined)));
}

/** A página nova entra pelo lado do destino, bloco a bloco, e os cards de cada coluna logo atrás. */
export function entrarNaPagina(raiz: HTMLElement | null, sentido: Sentido): void {
  if (raiz === null) return;
  const blocos = blocosDaPagina(raiz);
  for (const el of blocos) for (const a of el.getAnimations()) a.cancel(); // tira o "sumido" da saída
  if (menosMovimento()) return;
  raiz.setAttribute('data-paginando', '');
  const animacoes: Animation[] = [];
  blocos.forEach((el, i) => {
    const atraso = Math.min(i, 8) * 45;
    animacoes.push(el.animate([{ opacity: 0, transform: `translate3d(${sentido * 64}px, 0, 0)` }, { opacity: 1, transform: 'none' }], { duration: 520, delay: atraso, easing: MOMENTO, fill: 'backwards' }));
    [...el.querySelectorAll<HTMLElement>('.cascata > *')].slice(0, 12).forEach((card, j) => {
      animacoes.push(card.animate([{ opacity: 0, transform: `translate3d(${sentido * 28}px, 10px, 0)` }, { opacity: 1, transform: 'none' }], { duration: 480, delay: atraso + 90 + j * 35, easing: MOMENTO, fill: 'backwards' }));
    });
  });
  // Enquanto as colunas entram de lado, o quadro não mostra barra de rolagem.
  void Promise.all(animacoes.map((a) => a.finished.catch(() => undefined))).then(() => raiz.removeAttribute('data-paginando'));
}

/**
 * true quando o funil montou na volta de um workspace: o véu já faz o movimento, então a tela não
 * repete a entrada em cascata (a classe sem-entrada-dupla desliga em tokens.css) e nada se mexe
 * enquanto o véu mede onde fica o cabeçalho.
 */
export function useEntrouPorTransicao(): boolean {
  const [entrou] = useState(() => document.documentElement.dataset.veu !== undefined);
  return entrou;
}
