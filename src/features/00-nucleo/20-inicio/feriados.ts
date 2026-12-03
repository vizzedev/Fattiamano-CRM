/**
 * DMC:    FTT-00-40-00-200A
 * Título: Núcleo › Início › Feriados nacionais, de Mato Grosso do Sul e de Campo Grande
 * BREX:   FTT-00-00-00-022A
 *
 * Fontes: Lei 662/1949 e Lei 14.759/2023 (nacionais), feriado estadual de 11 de outubro (MS),
 * feriados municipais de Campo Grande (13/06 e 26/08) e Decreto municipal 16.469/2025
 * (pontos facultativos). Datas móveis saem da Páscoa.
 */

export type Esfera = 'nacional' | 'estadual' | 'municipal' | 'facultativo';

export interface Feriado {
  readonly data: string; // AAAA-MM-DD
  readonly nome: string;
  readonly esfera: Esfera;
}

export const ROTULO_ESFERA: Readonly<Record<Esfera, string>> = {
  nacional: 'Nacional',
  estadual: 'Estadual (MS)',
  municipal: 'Municipal (Campo Grande)',
  facultativo: 'Ponto facultativo',
};

type Fixo = readonly [mes: number, dia: number, nome: string, esfera: Esfera];

const FIXOS: readonly Fixo[] = [
  [1, 1, 'Confraternização Universal', 'nacional'],
  [4, 21, 'Tiradentes', 'nacional'],
  [5, 1, 'Dia do Trabalho', 'nacional'],
  [6, 13, 'Santo Antônio, padroeiro de Campo Grande', 'municipal'],
  [8, 26, 'Aniversário de Campo Grande', 'municipal'],
  [9, 7, 'Independência do Brasil', 'nacional'],
  [10, 11, 'Criação do Estado de Mato Grosso do Sul', 'estadual'],
  [10, 12, 'Nossa Senhora Aparecida', 'nacional'],
  [11, 2, 'Finados', 'nacional'],
  [11, 15, 'Proclamação da República', 'nacional'],
  [11, 20, 'Dia da Consciência Negra', 'nacional'],
  [12, 25, 'Natal', 'nacional'],
];

/** Dias depois (ou antes, se negativo) do domingo de Páscoa. */
const MOVEIS: readonly (readonly [deslocamento: number, nome: string, esfera: Esfera])[] = [
  [-48, 'Carnaval', 'facultativo'],
  [-47, 'Carnaval', 'facultativo'],
  [-46, 'Quarta-feira de Cinzas (até 13h)', 'facultativo'],
  [-2, 'Sexta-feira Santa', 'nacional'],
  [60, 'Corpus Christi', 'facultativo'],
];

const doisDigitos = (n: number): string => String(n).padStart(2, '0');

export const dataIso = (ano: number, mes: number, dia: number): string => `${ano}-${doisDigitos(mes)}-${doisDigitos(dia)}`;

/** Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher), como [mês, dia]. */
export function pascoa(ano: number): readonly [number, number] {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return [mes, dia];
}

function somarDiasIso(ano: number, mes: number, dia: number, dias: number): string {
  const d = new Date(Date.UTC(ano, mes - 1, dia + dias));
  return dataIso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

/** Todos os feriados e pontos facultativos do ano, em ordem de data. */
export function feriadosDoAno(ano: number): Feriado[] {
  const [pm, pd] = pascoa(ano);
  const fixos = FIXOS.map(([mes, dia, nome, esfera]) => ({ data: dataIso(ano, mes, dia), nome, esfera }));
  const moveis = MOVEIS.map(([desl, nome, esfera]) => ({ data: somarDiasIso(ano, pm, pd, desl), nome, esfera }));
  return [...fixos, ...moveis].sort((x, y) => x.data.localeCompare(y.data));
}

/** Feriados de um mês (1 a 12). */
export function feriadosDoMes(ano: number, mes: number): Feriado[] {
  const prefixo = `${ano}-${doisDigitos(mes)}-`;
  return feriadosDoAno(ano).filter((f) => f.data.startsWith(prefixo));
}

/** Próximo feriado de verdade (sem ponto facultativo) a partir de hoje, inclusive. */
export function proximoFeriado(hojeIso: string): Feriado | undefined {
  const ano = Number(hojeIso.slice(0, 4));
  return [...feriadosDoAno(ano), ...feriadosDoAno(ano + 1)].find((f) => f.esfera !== 'facultativo' && f.data >= hojeIso);
}
