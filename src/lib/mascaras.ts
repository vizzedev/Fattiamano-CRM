/**
 * DMC:    FTT-00-00-70-200A
 * Título: Núcleo › Utilidades › Máscaras de digitação (moeda, CPF/CNPJ, telefone) e leitura dos valores
 * BREX:   FTT-00-00-00-022A
 *
 * Moeda: a pessoa digita livre ("400000" ou "400000,5") e o campo mostra "400.000" / "400.000,5";
 * o ponto é sempre separador de milhar e a vírgula separa os centavos (até 2 casas).
 */

export const soDigitos = (texto: string): string => texto.replace(/\D/g, '');

function juntar(partes: readonly string[], separadores: readonly string[]): string {
  return partes.reduce((acc, parte, i) => (parte === '' ? acc : `${acc}${i === 0 ? '' : separadores[i - 1] ?? ''}${parte}`), '');
}

function cpf(d: string): string {
  return juntar([d.slice(0, 3), d.slice(3, 6), d.slice(6, 9), d.slice(9, 11)], ['.', '.', '-']);
}

function cnpj(d: string): string {
  return juntar([d.slice(0, 2), d.slice(2, 5), d.slice(5, 8), d.slice(8, 12), d.slice(12, 14)], ['.', '.', '/', '-']);
}

/** CPF (até 11 dígitos) ou CNPJ (12 a 14). Com o tipo, fica preso a um dos dois. */
export function mascararDocumento(texto: string, tipo?: 'pf' | 'pj'): string {
  const d = soDigitos(texto).slice(0, tipo === 'pf' ? 11 : 14);
  return tipo === 'pj' || (tipo === undefined && d.length > 11) ? cnpj(d) : cpf(d);
}

/** Agrupa a parte inteira com ponto e deixa até 2 casas depois da vírgula. */
export function mascararMoeda(texto: string): string {
  const limpo = texto.replace(/[^\d,]/g, '');
  const [inteiro = '', ...resto] = limpo.split(',');
  const semZeros = inteiro.replace(/^0+(?=\d)/, '');
  const grupos = semZeros.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (!limpo.includes(',')) return grupos;
  return `${grupos || '0'},${resto.join('').slice(0, 2)}`;
}

/** "400.000,50" → 400000.5; vazio ou inválido → NaN. */
export function lerMoeda(texto: string): number {
  const normal = texto.replace(/R\$/g, '').replace(/\s/g, '').replace(/\./g, '').replace(',', '.');
  return /^\d+(\.\d*)?$/.test(normal) ? Number(normal) : Number.NaN;
}

/** Número para o campo de moeda: "1.250" ou "1.250,50". */
export function moedaNoCampo(valor: number): string {
  if (!Number.isFinite(valor)) return '';
  const inteiro = Number.isInteger(Math.round(valor * 100) / 100);
  return valor.toLocaleString('pt-BR', { minimumFractionDigits: inteiro ? 0 : 2, maximumFractionDigits: 2 });
}

/** (67) 99999-9999 ou (67) 3333-4444. */
export function mascararTelefone(texto: string): string {
  const d = soDigitos(texto).slice(0, 11);
  if (d.length <= 2) return d.length === 0 ? '' : `(${d}`;
  const meio = d.length === 11 ? 7 : 6;
  return d.length <= meio ? `(${d.slice(0, 2)}) ${d.slice(2)}` : `(${d.slice(0, 2)}) ${d.slice(2, meio)}-${d.slice(meio)}`;
}

/** Posição do cursor depois de mascarar: mantém o mesmo número de dígitos (e vírgula) à esquerda. */
export function cursorDepois(antes: string, posicao: number, depois: string): number {
  const conta = antes.slice(0, posicao).replace(/[^\d,]/g, '').length;
  if (conta === 0) return depois.search(/[\d,]/) === -1 ? depois.length : depois.search(/[\d,]/);
  let vistos = 0;
  for (let i = 0; i < depois.length; i++) {
    if (/[\d,]/.test(depois[i] ?? '')) vistos++;
    if (vistos === conta) return i + 1;
  }
  return depois.length;
}

/** Texto mascarado e onde fica o cursor, a partir do que está no campo. */
export function mascarar(antes: string, posicao: number | null, mascara: (texto: string) => string): { readonly texto: string; readonly cursor: number } {
  const texto = mascara(antes);
  return { texto, cursor: cursorDepois(antes, posicao ?? antes.length, texto) };
}
