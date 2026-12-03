/**
 * DMC:    FTT-30-90-00-230A
 * Título: Comercial › Promob › Catálogo de cores (código do Promob → padrão da chapa)
 * BREX:   FTT-00-00-00-022A
 *
 * As cores de partida são as que apareceram nos orçamentos da loja. A cor média (hex) é aproximada
 * e serve de amostra até a gestão cadastrar o catálogo completo.
 */

export const MATERIAIS = ['MDP', 'MDF', 'MDF Cristallo', 'Lâmina natural'] as const;
export type MaterialDaCor = (typeof MATERIAIS)[number];

export interface CorDePlanejados {
  /** "CIN": 2 a 5 letras ou números, maiúsculo, único. */
  readonly codigo: string;
  readonly nome: string;
  readonly material: MaterialDaCor;
  /** Fabricante da chapa (Berneck, Arauco, Duratex…). */
  readonly fabricante: string;
  /** Cor média, para a amostra. */
  readonly hex: string;
  /** Desligada: ainda reconhecida em orçamento antigo, some das listas. */
  readonly ativa: boolean;
}

const cor = (codigo: string, nome: string, hex: string): CorDePlanejados => ({ codigo, nome, material: 'MDP', fabricante: '', hex, ativa: true });

export const CORES_DE_PARTIDA: readonly CorDePlanejados[] = [
  cor('BRA', 'Branco', '#F4F3EF'),
  cor('OFW', 'Off White', '#ECE7DC'),
  cor('BEI', 'Beige', '#D8C6A6'),
  cor('NUD', 'Nude Vel', '#CDB7A3'),
  cor('MAC', 'Macadâmia', '#C29E77'),
  cor('CAR', 'Carvalho', '#AE8659'),
  cor('CIN', 'Cinamomo', '#946649'),
  cor('GIP', 'Gianduia Puro', '#674735'),
];

export const CODIGO_DE_COR = /^[A-Z0-9]{2,5}$/;

export function corDoCodigo(catalogo: readonly CorDePlanejados[], codigo: string): CorDePlanejados | undefined {
  return catalogo.find((c) => c.codigo === codigo);
}

/** Problemas do catálogo antes de salvar: código no formato, sem repetição, e nome preenchido. */
export function problemasDoCatalogo(catalogo: readonly CorDePlanejados[]): string[] {
  const vistos = new Set<string>();
  const problemas: string[] = [];
  for (const c of catalogo) {
    if (!CODIGO_DE_COR.test(c.codigo)) problemas.push(`Código "${c.codigo}": use de 2 a 5 letras ou números, em maiúsculas.`);
    else if (vistos.has(c.codigo)) problemas.push(`O código ${c.codigo} aparece duas vezes.`);
    vistos.add(c.codigo);
    if (c.nome.trim() === '') problemas.push(`A cor ${c.codigo} está sem nome.`);
    if (!/^#[0-9a-f]{6}$/i.test(c.hex)) problemas.push(`A cor ${c.codigo} está com a amostra inválida.`);
  }
  return problemas;
}

const semAcento = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Cores do catálogo citadas no texto de cor do ambiente, na ordem em que aparecem (para as amostras do orçamento). */
export function amostrasNoTexto(texto: string, catalogo: readonly CorDePlanejados[]): CorDePlanejados[] {
  const alvo = ` ${semAcento(texto).replace(/[^a-z0-9]+/g, ' ')} `;
  return catalogo
    .map((c) => ({ c, em: alvo.indexOf(` ${semAcento(c.nome).replace(/[^a-z0-9]+/g, ' ').trim()} `) }))
    .filter((x) => x.em >= 0 && x.c.nome.trim() !== '')
    .sort((a, b) => a.em - b.em)
    .map((x) => x.c);
}
