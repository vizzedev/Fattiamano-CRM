/**
 * DMC:    FTT-30-30-80-200A
 * Título: Comercial › Negociação › Tabela de taxas do cartão por faixa de volume mensal
 * BREX:   FTT-00-00-00-022A
 *
 * Regra trazida do app da equipe: no cartão, o saldo leva a taxa da operadora (de 1x a 12x),
 * e a taxa depende da faixa de volume que a loja passa no cartão por mês.
 */
export const FAIXAS_CARTAO = ['ate_19k', 'de_20k_a_39k', 'de_40k_a_79k', 'acima_80k'] as const;
export type FaixaCartao = (typeof FAIXAS_CARTAO)[number];

export const ROTULO_FAIXA_CARTAO: Readonly<Record<FaixaCartao, string>> = {
  ate_19k: 'Até R$ 19.999 por mês',
  de_20k_a_39k: 'R$ 20 mil a R$ 39.999 por mês',
  de_40k_a_79k: 'R$ 40 mil a R$ 79.999 por mês',
  acima_80k: 'Acima de R$ 80 mil por mês',
};

export const MAX_PARCELAS_CARTAO = 12;

/** Taxa (%) por número de parcelas, de 1x a 12x, em cada faixa. */
export const TABELA_CARTAO: Readonly<Record<FaixaCartao, readonly number[]>> = {
  ate_19k: [3.15, 5.39, 6.12, 6.85, 7.57, 8.28, 8.99, 9.69, 10.38, 11.06, 11.74, 12.4],
  de_20k_a_39k: [2.89, 4.22, 4.83, 5.44, 6.05, 6.64, 7.24, 7.82, 8.41, 8.98, 9.56, 10.12],
  de_40k_a_79k: [2.79, 4.08, 4.65, 5.21, 5.77, 6.32, 6.87, 7.42, 7.96, 8.49, 9.03, 9.56],
  acima_80k: [2.69, 3.94, 4.46, 4.98, 5.49, 5.99, 6.51, 6.99, 7.51, 7.99, 8.49, 8.99],
};

const LIMITES: readonly (readonly [number, FaixaCartao])[] = [[80000, 'acima_80k'], [40000, 'de_40k_a_79k'], [20000, 'de_20k_a_39k']];

/** Faixa a partir do volume mensal no cartão (R$). */
export function faixaDoVolume(volumeMensal: number): FaixaCartao {
  return LIMITES.find(([minimo]) => volumeMensal >= minimo)?.[1] ?? 'ate_19k';
}

/** Taxa total (%) para `parcelas` no cartão; parcelas fora de 1–12 são recusadas. */
export function taxaCartao(parcelas: number, faixa: FaixaCartao): number {
  if (!Number.isInteger(parcelas) || parcelas < 1 || parcelas > MAX_PARCELAS_CARTAO) {
    throw new RangeError(`No cartão, de 1 a ${MAX_PARCELAS_CARTAO} parcelas.`);
  }
  return TABELA_CARTAO[faixa].at(parcelas - 1) ?? 0;
}
