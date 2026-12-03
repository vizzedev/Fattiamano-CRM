/**
 * DMC:    FTT-00-40-10-200A
 * Título: Núcleo › Início › Grade do calendário do mês e data de hoje em Campo Grande
 * BREX:   FTT-00-00-00-022A
 */
import { dataIso } from './feriados';

export const FUSO = 'America/Campo_Grande';

export const NOMES_MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'] as const;
export const DIAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'] as const;

/** Data de hoje (AAAA-MM-DD) no fuso de Campo Grande. */
export function hojeEmCampoGrande(agora: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(agora);
}

/** Semanas do mês (1 a 12), de domingo a sábado; null nos dias de fora do mês. */
export function semanasDoMes(ano: number, mes: number): (string | null)[][] {
  const primeiro = new Date(Date.UTC(ano, mes - 1, 1)).getUTCDay();
  const dias = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  const celulas: (string | null)[] = [...Array<null>(primeiro).fill(null), ...Array.from({ length: dias }, (_, i) => dataIso(ano, mes, i + 1))];
  while (celulas.length % 7 !== 0) celulas.push(null);
  const semanas: (string | null)[][] = [];
  for (let i = 0; i < celulas.length; i += 7) semanas.push(celulas.slice(i, i + 7));
  return semanas;
}

/** Mês seguinte ou anterior, como [ano, mês]. */
export function mesVizinho(ano: number, mes: number, passo: 1 | -1): readonly [number, number] {
  const m = mes + passo;
  if (m === 0) return [ano - 1, 12];
  return m === 13 ? [ano + 1, 1] : [ano, m];
}
