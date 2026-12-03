/**
 * DMC:    FTT-00-50-00-200A
 * Título: Núcleo › Preferências › Tema (claro ou escuro) e escala da tela, lembrados no navegador
 * BREX:   FTT-00-00-00-022A
 */

export const TEMAS = ['claro', 'escuro'] as const;
export type Tema = (typeof TEMAS)[number];

export const ESCALAS = [75, 100, 150] as const;
export type Escala = (typeof ESCALAS)[number];

export interface Preferencias {
  readonly tema: Tema;
  readonly escala: Escala;
}

export const PADRAO: Preferencias = { tema: 'claro', escala: 100 };
const CHAVE = 'ftt-preferencias-tela';

/** Lê o que foi salvo; qualquer valor estranho volta ao padrão. */
export function interpretar(bruto: string | null): Preferencias {
  if (!bruto) return PADRAO;
  try {
    const v: unknown = JSON.parse(bruto);
    if (typeof v !== 'object' || v === null) return PADRAO;
    const tema = TEMAS.find((t) => 'tema' in v && t === v.tema) ?? PADRAO.tema;
    const escala = ESCALAS.find((e) => 'escala' in v && e === v.escala) ?? PADRAO.escala;
    return { tema, escala };
  } catch {
    return PADRAO;
  }
}

export function lerPreferencias(): Preferencias {
  try { return interpretar(localStorage.getItem(CHAVE)); } catch { return PADRAO; }
}

export function gravarPreferencias(p: Preferencias): void {
  try { localStorage.setItem(CHAVE, JSON.stringify(p)); } catch { /* sem armazenamento: vale só nesta visita */ }
}

/** Aplica no documento: atributo do tema e variável da escala usada pelo CSS. */
export function aplicarPreferencias(p: Preferencias): void {
  const raiz = document.documentElement;
  raiz.setAttribute('data-tema', p.tema);
  raiz.style.setProperty('--escala', String(p.escala / 100));
}
