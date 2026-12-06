/**
 * DMC:    FTT-50-00-30-200A
 * Título: Financeiro › Base › Nome do mês por extenso ("2026-12" → "Dezembro de 2026")
 * BREX:   FTT-00-00-00-022A
 */
const NOMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'] as const;

export function nomeDoMes(mes: string): string {
  return `${NOMES[Number(mes.slice(5, 7)) - 1] ?? mes} de ${mes.slice(0, 4)}`;
}
