/**
 * DMC:    FTT-00-00-70-200A
 * Título: Núcleo › Utilidades › Máscaras de digitação (moeda, CPF/CNPJ, telefone) e leitura dos valores
 * BREX:   FTT-00-00-00-022A
 *
 * Moeda: os dígitos entram pela direita, como nos apps de banco, e o campo sempre mostra os centavos
 * ("400000" vira "4.000,00"); o ponto é separador de milhar e a vírgula separa os centavos.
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

/** Como nos apps de banco: os dígitos entram pela direita e a vírgula dos centavos fica sempre lá ("4" → "0,04", "400000" → "4.000,00"). */
export function mascararMoeda(texto: string): string {
  const d = soDigitos(texto).replace(/^0+/, '').slice(0, 15);
  if (d === '') return '';
  return (Number(d) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** "400.000,50" → 400000.5; vazio ou inválido → NaN. */
export function lerMoeda(texto: string): number {
  const normal = texto.replace(/R\$/g, '').replace(/\s/g, '').replace(/\./g, '').replace(',', '.');
  return /^\d+(\.\d*)?$/.test(normal) ? Number(normal) : Number.NaN;
}

/** Número para o campo de moeda: "1.250,00". */
export function moedaNoCampo(valor: number): string {
  if (!Number.isFinite(valor)) return '';
  return valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** (67) 99999-9999 ou (67) 3333-4444. */
export function mascararTelefone(texto: string): string {
  const d = soDigitos(texto).slice(0, 11);
  if (d.length <= 2) return d.length === 0 ? '' : `(${d}`;
  const meio = d.length === 11 ? 7 : 6;
  return d.length <= meio ? `(${d.slice(0, 2)}) ${d.slice(2)}` : `(${d.slice(0, 2)}) ${d.slice(2, meio)}-${d.slice(meio)}`;
}

/** Posição do cursor depois de mascarar: mantém o mesmo número de dígitos à direita dele (vale para máscara que cresce pela esquerda ou pela direita). */
export function cursorDepois(antes: string, posicao: number, depois: string): number {
  const aDireita = soDigitos(antes.slice(posicao)).length;
  if (aDireita === 0) return depois.length;
  let vistos = 0;
  for (let i = depois.length - 1; i >= 0; i--) {
    if (/\d/.test(depois[i] ?? '')) vistos++;
    if (vistos === aDireita) return i;
  }
  return 0;
}

/** Texto mascarado e onde fica o cursor, a partir do que está no campo. */
export function mascarar(antes: string, posicao: number | null, mascara: (texto: string) => string): { readonly texto: string; readonly cursor: number } {
  const texto = mascara(antes);
  return { texto, cursor: cursorDepois(antes, posicao ?? antes.length, texto) };
}
