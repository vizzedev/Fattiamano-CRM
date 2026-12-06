/**
 * DMC:    FTT-30-30-00-200A
 * Título: Comercial › Negociação › Cálculo da proposta (valores, pagamento, resultado)
 * BREX:   FTT-00-00-00-022A
 */
import { faixaDoVolume, MAX_PARCELAS_CARTAO, taxaCartao } from './cartao';

export interface Parametros {
  readonly markup: number;
  readonly parcelasSemJuros: number;
  readonly jurosMensalPct: number; // parcelamento direto (Pix) acima do limite
  readonly volumeCartaoMensal: number; // R$ por mês no cartão: define a faixa da tabela de taxas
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
  volumeCartaoMensal: 80000,
  fretePct: 13,
  montagemPct: 17,
  impostoPct: 10,
  operacionalPct: 15,
  comissaoProjetistaPct: 2,
  comissaoGerentePct: 1,
  comissaoVendedoraPct: 2,
  comissaoArquitetoPct: 10, // RT (reserva técnica), ajustável por negócio
};

export const MAX_PARCELAS = 24;

export type ModalidadeSaldo = 'pix' | 'cartao';

export interface EntradaProposta {
  readonly custos: readonly number[]; // custo de fábrica dos ambientes ativos
  readonly descontoPct: number;
  /** Desconto em R$ exatos; só vale se o % arredondado para baixo for o próprio descontoPct. */
  readonly descontoValor?: number | undefined;
  readonly parcelas: number;
  readonly comArquiteto: boolean;
  /** Entrada combinada em R$; sem valor, a entrada cobre o custo de fábrica. */
  readonly entradaValor?: number | undefined;
  readonly modalidade?: ModalidadeSaldo | undefined;
  /** Saldo no Pix sem juros mesmo acima do limite (condição fora do padrão, aprovada à parte). */
  readonly semJurosForaDoPadrao?: boolean | undefined;
  /** RT do arquiteto neste negócio; sem valor, usa o padrão dos parâmetros. */
  readonly rtPct?: number | undefined;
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

function validarOpcionais(e: EntradaProposta): void {
  if (e.entradaValor !== undefined && !(Number.isFinite(e.entradaValor) && e.entradaValor >= 0)) throw new RangeError('Entrada inválida.');
  if (e.rtPct !== undefined && !(e.rtPct >= 0 && e.rtPct <= 30)) throw new RangeError('RT fora da faixa 0–30%.');
}

function validar(e: EntradaProposta, p: Parametros): void {
  validarOpcionais(e);
  if (e.custos.some((c) => !Number.isFinite(c) || c < 0)) throw new RangeError('Custo de fábrica inválido.');
  if (!(e.descontoPct >= 0 && e.descontoPct <= 100)) throw new RangeError('Desconto fora da faixa 0–100.');
  const max = e.modalidade === 'cartao' ? MAX_PARCELAS_CARTAO : MAX_PARCELAS;
  if (!Number.isInteger(e.parcelas) || e.parcelas < 1 || e.parcelas > max) {
    throw new RangeError(`Parcelas devem ser de 1 a ${max}.`);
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
  const comissoes = p.comissaoProjetistaPct + p.comissaoGerentePct + p.comissaoVendedoraPct + (e.comArquiteto ? (e.rtPct ?? p.comissaoArquitetoPct) : 0);
  return sobreCusto + negociado * ((p.impostoPct + p.operacionalPct + comissoes) / 100);
}

/** Juros mensais do Pix: zero até o limite sem juros. */
export function taxaDoSaldo(parcelas: number, p: Parametros): number {
  return parcelas <= p.parcelasSemJuros ? 0 : p.jurosMensalPct;
}

interface Saldo { readonly valorParcela: number; readonly juros: number }

/** Pix pela tabela Price; cartão com a taxa da operadora sobre o saldo, dividido em parcelas iguais. */
function parcelasDoSaldo(saldo: number, e: EntradaProposta, p: Parametros): Saldo {
  if (saldo <= 0) return { valorParcela: 0, juros: 0 };
  if (e.modalidade === 'cartao') {
    const juros = arred(saldo * (taxaCartao(e.parcelas, faixaDoVolume(p.volumeCartaoMensal)) / 100));
    return { valorParcela: arred((saldo + juros) / e.parcelas), juros };
  }
  const taxa = e.semJurosForaDoPadrao ? 0 : taxaDoSaldo(e.parcelas, p);
  const valorParcela = arred(valorParcelaPrice(saldo, e.parcelas, taxa));
  return { valorParcela, juros: arred(taxa > 0 ? valorParcela * e.parcelas - saldo : 0) };
}

function entradaDe(e: EntradaProposta, custoFabrica: number, negociado: number): number {
  const sugerida = e.entradaValor ?? Math.ceil(custoFabrica / 10) * 10;
  return arred(Math.min(negociado, sugerida));
}

export function calcularProposta(e: EntradaProposta, p: Parametros = PARAMETROS_PADRAO): Proposta {
  validar(e, p);
  const custoFabrica = arred(e.custos.reduce((s, c) => s + c, 0));
  const tabela = arred(custoFabrica * p.markup);
  const exato = descontoExato(tabela, e.descontoPct, e.descontoValor);
  const negociado = arred(exato === null ? tabela * (1 - e.descontoPct / 100) : tabela - exato);
  const entrada = entradaDe(e, custoFabrica, negociado);
  const saldo = arred(negociado - entrada);
  const { valorParcela, juros } = parcelasDoSaldo(saldo, e, p);
  const custosTotais = arred(custosDaVenda(custoFabrica, negociado, e, p));
  const lucro = arred(negociado - custosTotais);
  const margemPct = negociado > 0 ? arred((lucro / negociado) * 100) : 0;
  return {
    custoFabrica, tabela, desconto: arred(tabela - negociado), negociado, entrada, saldo,
    parcelas: e.parcelas, valorParcela, juros, totalCliente: arred(negociado + juros), custosTotais, lucro, margemPct,
  };
}

/**
 * "Chegar em R$": o desconto (em %, com duas casas, como o banco guarda) que leva a tabela ao valor ideal.
 * O markup não muda: o desconto segue as alçadas. Nulo quando não dá (sem tabela, alvo zerado ou acima da tabela).
 */
/** % do desconto para um valor em R$, arredondado para baixo em 2 casas (o que fica gravado no negócio). */
export function pctDoDesconto(tabela: number, valor: number): number {
  return tabela > 0 ? Math.floor((valor / tabela) * 10000 + 1e-9) / 100 : 0;
}

/**
 * O desconto em R$ guardado, se ainda combina com o % e a tabela de agora; senão null (vale o %).
 * Mudou o projeto (tabela) ou o % por outro caminho: o valor antigo deixa de valer sozinho.
 */
export function descontoExato(tabela: number, descontoPct: number, valor: number | undefined): number | null {
  if (valor === undefined || !(valor >= 0) || valor > tabela) return null;
  return pctDoDesconto(tabela, valor) === descontoPct ? arred(valor) : null;
}

export function descontoParaChegarEm(tabela: number, alvo: number): number | null {
  if (!(tabela > 0) || !(alvo > 0) || alvo > tabela) return null;
  // Arredonda o % para baixo: o valor fica igual ou um pouco acima do pedido, nunca abaixo.
  return Math.floor((1 - alvo / tabela) * 10000 + 1e-9) / 100;
}
