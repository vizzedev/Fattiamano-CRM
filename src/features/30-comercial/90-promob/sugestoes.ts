/**
 * DMC:    FTT-30-90-00-240A
 * Título: Comercial › Promob › Sugestões de cor, puxador, ferragem e "incluso" a partir das peças
 * BREX:   FTT-00-00-00-022A
 *
 * Escreve como o escritório escreve ("MDP Cinamomo e Nude Vel."). É sugestão: o projetista revisa.
 */
import { CODIGO_DE_COR, corDoCodigo, type CorDePlanejados } from './cores';
import type { PecaDoPromob } from './leitura';

/** Cor que pesa: 6% ou mais do custo com cor. O branco da caixa só entra sozinho ou acima de 35%. */
const PESO_MINIMO = 0.06;
const PESO_BRANCO = 0.35;
const BRANCO = 'BRA';

const maiusculo = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

/** Código da cor no fim da referência ("PA901 CIN") ou grudado no código da peça ("PI300BEI"); só vale o que o catálogo conhece. */
export function codigoDaCor(referencia: string, catalogo: readonly CorDePlanejados[]): string | null {
  const partes = referencia.trim().split(/\s+/).filter(Boolean);
  const ultimo = partes.length > 1 ? partes.at(-1) ?? '' : '';
  if (ultimo && corDoCodigo(catalogo, ultimo)) return ultimo;
  const grudado = (partes[0] ?? '').slice(-3);
  return grudado.length === 3 && corDoCodigo(catalogo, grudado) ? grudado : null;
}

/** Código com cara de cor que o catálogo não conhece: para avisar que falta cadastrar. */
function codigoDesconhecido(referencia: string, catalogo: readonly CorDePlanejados[]): string | null {
  const partes = referencia.trim().split(/\s+/).filter(Boolean);
  const ultimo = partes.length > 1 ? partes.at(-1) ?? '' : '';
  return ultimo && /^[A-Z]{2,5}$/.test(ultimo) && CODIGO_DE_COR.test(ultimo) && !corDoCodigo(catalogo, ultimo) ? ultimo : null;
}

export interface PesoDaCor {
  readonly codigo: string;
  readonly custo: number;
  /** Fração do custo com cor (0 a 1). */
  readonly fracao: number;
}

export function pesosDasCores(pecas: readonly PecaDoPromob[], catalogo: readonly CorDePlanejados[]): PesoDaCor[] {
  const custos = new Map<string, number>();
  for (const p of pecas) {
    const c = codigoDaCor(p.referencia, catalogo);
    if (c) custos.set(c, (custos.get(c) ?? 0) + p.preco);
  }
  const total = [...custos.values()].reduce((s, v) => s + v, 0);
  return [...custos].map(([codigo, custo]) => ({ codigo, custo, fracao: total > 0 ? custo / total : 0 })).sort((a, b) => b.custo - a.custo);
}

export function coresQuePesam(pesos: readonly PesoDaCor[]): PesoDaCor[] {
  const fortes = pesos.filter((p) => p.fracao >= PESO_MINIMO);
  const outras = fortes.some((p) => p.codigo !== BRANCO);
  return fortes.filter((p) => p.codigo !== BRANCO || !outras || p.fracao > PESO_BRANCO);
}

const juntarE = (nomes: readonly string[]): string => (nomes.length <= 1 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1) ?? ''}`);
const frase = (partes: readonly string[]): string => (partes.length === 0 ? '' : `${partes.join('; ')}.`);

/** "MDP Cinamomo e Nude Vel; MDF Lord." */
export function textoDeCor(pesos: readonly PesoDaCor[], catalogo: readonly CorDePlanejados[]): string {
  const porMaterial = new Map<string, string[]>();
  for (const p of coresQuePesam(pesos)) {
    const c = corDoCodigo(catalogo, p.codigo);
    if (c) porMaterial.set(c.material, [...(porMaterial.get(c.material) ?? []), c.nome]);
  }
  return frase([...porMaterial].map(([material, nomes]) => `${material} ${juntarE(nomes)}`));
}

const MARCAS = ['BLUM', 'HAFELE', 'STAM', 'FGV', 'GRASS'] as const;
const marcaDe = (d: string): string => MARCAS.find((m) => d.includes(m)) ?? '';
const comMarca = (texto: string, marca: string): string => (marca ? `${texto} - ${marca}` : texto);

function dobradica(d: string): string | null {
  if (/OCULTA/.test(d) && /DOBRADICA/.test(d)) return 'Dobradiças ocultas para porta mimetizada';
  if (!/^(DOB\.|DOBRADICA)/.test(d)) return null;
  const marca = marcaDe(d);
  if (/FECHO TOQUE|SEM MOLA/.test(d)) return comMarca('Dobradiças para fecho toque', marca);
  return comMarca(/AMORT/.test(d) ? 'Dobradiças com amortecedor' : 'Dobradiças', marca);
}

function corredica(d: string): string | null {
  if (!/^(CORREDICA|INVIS|TELESC)/.test(d)) return null;
  const tipo = /TELESC/.test(d) ? 'telescópicas' : 'invisíveis';
  const extras = [/TOTAL/.test(d) ? 'abertura total' : '', /AMORT/.test(d) ? 'amortecedor' : ''].filter(Boolean);
  return comMarca(`Corrediças ${tipo}${extras.length ? ` com ${extras.join(' e ')}` : ''}`, marcaDe(d));
}

function articulador(d: string): string | null {
  if (/ARTICULADOR DUO FORTE/.test(d)) return 'Articulador Duo Forte para basculante';
  if (/^ART FREE|AVENTOS/.test(d)) return 'Sistema Free para basculante';
  return /ARTICULADOR/.test(d) ? 'Articulador para basculante' : null;
}

export function textoDeFerragem(pecas: readonly PecaDoPromob[]): string {
  const grupos = [dobradica, corredica, articulador].map((regra) => [...new Set(pecas.map((p) => regra(maiusculo(p.descricao))).filter((x): x is string => x !== null))]);
  return frase(grupos.flat());
}

const NOMES_DE_PUXADOR: Readonly<Record<string, string>> = { SOTILE: 'Sottile', SOTTILE: 'Sottile' };

/** "PUX.KEN 128MM DOURADO MATTE" → "Puxador Ken dourado matte". */
export function nomeDoPuxador(descricao: string, catalogo: readonly CorDePlanejados[]): string | null {
  const d = maiusculo(descricao);
  if (/CAVA EMBUTID/.test(d)) return 'Puxador cava embutido';
  if (/USINADO/.test(d)) return 'Puxador usinado';
  if (!/^PUX(\.|ADOR\b)/.test(d)) return null;
  const palavras = d.replace(/^PUX(ADOR)?\.?\s*/, '').split(/\s+/)
    .filter((w) => w && !/^\d+(MM)?$/.test(w) && !corDoCodigo(catalogo, w) && !/^(ABA|VERT|PTAS|INFERIOR|SUPERIOR)$/.test(w));
  if (palavras.length === 0) return 'Puxador';
  const [primeira = '', ...resto] = palavras;
  const nome = NOMES_DE_PUXADOR[primeira] ?? primeira.charAt(0) + primeira.slice(1).toLowerCase();
  return ['Puxador', nome, ...resto.map((w) => w.toLowerCase())].join(' ');
}

export function textoDePuxador(pecas: readonly PecaDoPromob[], catalogo: readonly CorDePlanejados[]): string {
  const nomes = new Set(pecas.map((p) => nomeDoPuxador(p.descricao, catalogo)).filter((x): x is string => x !== null));
  if (pecas.some((p) => /FECHO TOQUE/.test(maiusculo(p.descricao)))) nomes.add('Puxador fecho toque');
  return frase([...nomes]);
}

const INCLUSOS: readonly (readonly [RegExp, string])[] = [
  [/PERFIL DE LED|CONJUNTO DE LED|FORRO - LED/, 'Perfil de LED'],
  [/ESPELHO/, 'Espelho'],
  [/RETA_ALU|PORTA.*ALUMINIO/, 'Portas de alumínio'],
  [/SAPATEIRA/, 'Sapateiras'],
  [/CABIDE/, 'Cabideiro'],
  [/DIVISOR (VON ORT|DE TALHER)/, 'Divisor de talheres'],
  [/LIXEIRA.*DUPLA/, 'Lixeira dupla deslizante'],
  [/LIXEIRA/, 'Lixeira deslizante'],
  [/PORTA.?VASSOURA/, 'Porta-vassouras'],
  [/TULHA/, 'Tulha'],
  [/RIPAD/, 'Painel ripado'],
  [/MAO FRANCESA/, 'Mãos-francesas'],
  [/GRELHA/, 'Grelha de ventilação'],
  [/PROTETOR/, 'Protetor de prateleira'],
  [/ORGANIZADOR/, 'Organizadores'],
];

/** Avulso que é mão de obra ou peça de montagem: não vai para o cliente. */
const MAO_DE_OBRA = /^(ITE(M|NS) EXTRAS?|SUPORTE|PES?\b|PE PARA|SAPATA|KIT)/;

export function textoDeIncluso(pecas: readonly PecaDoPromob[]): string {
  const itens = new Set<string>();
  for (const p of pecas) {
    const d = maiusculo(p.descricao);
    const regra = INCLUSOS.find(([r]) => r.test(d));
    if (regra) itens.add(regra[1]);
    else if (p.avulso && !MAO_DE_OBRA.test(d) && p.descricao.trim()) itens.add(p.descricao.trim().charAt(0).toUpperCase() + p.descricao.trim().slice(1).toLowerCase());
  }
  return itens.size === 0 ? '' : `INCLUSO: ${[...itens].join('; ')}.`;
}

export interface Sugestao {
  readonly cor: string;
  readonly puxador: string;
  readonly ferragem: string;
  readonly observacao: string;
  readonly pesos: readonly PesoDaCor[];
  /** Códigos com cara de cor que o catálogo não conhece. */
  readonly semCadastro: readonly string[];
}

export function sugerirTextos(pecas: readonly PecaDoPromob[], catalogo: readonly CorDePlanejados[]): Sugestao {
  const pesos = pesosDasCores(pecas, catalogo);
  const semCadastro = [...new Set(pecas.map((p) => codigoDesconhecido(p.referencia, catalogo)).filter((x): x is string => x !== null))];
  return {
    cor: textoDeCor(pesos, catalogo), puxador: textoDePuxador(pecas, catalogo), ferragem: textoDeFerragem(pecas), observacao: textoDeIncluso(pecas), pesos, semCadastro,
  };
}
