/**
 * DMC:    FTT-30-30-00-200A
 * Título: Comercial › Negociação › Cálculo da proposta (valores, pagamento, resultado)
 * BREX:   FTT-00-00-00-022A
 */
export interface Parametros {
  readonly markup: number;
  readonly parcelasSemJuros: number;
  readonly jurosMensalPct: number;
  readonly fretePct: number; // sobre custo de fábrica
  readonly montagemPct: number; // sobre custo de fábrica
  readonly impostoPct: number; // sobre venda
  readonly operacionalPct: number; // sobre venda
  readonly comissaoProjetistaPct: number;
  readonly comissaoGerentePct: number;
  readonly comissaoVendedoraPct: number;
  readonly comissaoArquitetoPct: number;
}

export const PARAMETROS_PADRAO: Parametros = {
  markup: 2.75,
  parcelasSemJuros: 5,
  jurosMensalPct: 1,
  fretePct: 13,
  montagemPct: 17,
  impostoPct: 10,
  operacionalPct: 15,
  comissaoProjetistaPct: 2,
  comissaoGerentePct: 1,
  comissaoVendedoraPct: 2,
  comissaoArquitetoPct: 5,
};

export const MAX_PARCELAS = 24;

export interface EntradaProposta {
  readonly custos: readonly number[]; // custo de fábrica dos ambientes ativos
  readonly descontoPct: number;
  readonly parcelas: number;
  readonly comArquiteto: boolean;
}

export interface Proposta {
  readonly custoFabrica: number;
  readonly tabela: number;
  readonly desconto: number;
  readonly negociado: number;
  readonly entrada: number;
  readonly saldo: number;
  readonly parcelas: number;
  readonly valorParcela: number;
  readonly juros: number;
  readonly totalCliente: number;
  readonly custosTotais: number;
  readonly lucro: number;
  readonly margemPct: number;
}

export const arred = (v: number): number => Math.round(v * 100) / 100;

function validar(e: EntradaProposta, p: Parametros): void {
  if (e.custos.some((c) => !Number.isFinite(c) || c < 0)) throw new RangeError('Custo de fábrica inválido.');
  if (!(e.descontoPct >= 0 && e.descontoPct <= 100)) throw new RangeError('Desconto fora da faixa 0–100.');
  if (!Number.isInteger(e.parcelas) || e.parcelas < 1 || e.parcelas > MAX_PARCELAS) {
    throw new RangeError(`Parcelas devem ser de 1 a ${MAX_PARCELAS}.`);
  }
  if (p.markup < 1) throw new RangeError('Markup menor que 1 vende abaixo do custo.');
}

/** Parcela pela tabela Price; sem juros quando a taxa é zero. */
export function valorParcelaPrice(saldo: number, parcelas: number, jurosMensalPct: number): number {
  if (jurosMensalPct === 0) return saldo / parcelas;
  const i = jurosMensalPct / 100;
  return (saldo * i) / (1 - (1 + i) ** -parcelas);
}

function custosDaVenda(custoFabrica: number, negociado: number, e: EntradaProposta, p: Parametros): number {
  const sobreCusto = custoFabrica * (1 + (p.fretePct + p.montagemPct) / 100);
  const comissoes = p.comissaoProjetistaPct + p.comissaoGerentePct + p.comissaoVendedoraPct + (e.comArquiteto ? p.comissaoArquitetoPct : 0);
  return sobreCusto + negociado * ((p.impostoPct + p.operacionalPct + comissoes) / 100);
}

export function calcularProposta(e: EntradaProposta, p: Parametros = PARAMETROS_PADRAO): Proposta {
  validar(e, p);
  const custoFabrica = arred(e.custos.reduce((s, c) => s + c, 0));
  const tabela = arred(custoFabrica * p.markup);
  const negociado = arred(tabela * (1 - e.descontoPct / 100));
  const entrada = arred(Math.min(negociado, Math.ceil(custoFabrica / 10) * 10));
  const saldo = arred(negociado - entrada);
  const taxa = e.parcelas > p.parcelasSemJuros ? p.jurosMensalPct : 0;
  const valorParcela = arred(saldo > 0 ? valorParcelaPrice(saldo, e.parcelas, taxa) : 0);
  const juros = arred(saldo > 0 && taxa > 0 ? valorParcela * e.parcelas - saldo : 0);
  const custosTotais = arred(custosDaVenda(custoFabrica, negociado, e, p));
  const lucro = arred(negociado - custosTotais);
  const margemPct = negociado > 0 ? arred((lucro / negociado) * 100) : 0;
  return {
    custoFabrica, tabela, desconto: arred(tabela - negociado), negociado, entrada, saldo,
    parcelas: e.parcelas, valorParcela, juros, totalCliente: arred(negociado + juros), custosTotais, lucro, margemPct,
  };
}
