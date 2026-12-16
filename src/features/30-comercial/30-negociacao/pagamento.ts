/**
 * DMC:    FTT-30-30-50-200A
 * Título: Comercial › Negociação › Plano e cronograma de pagamento
 * BREX:   FTT-00-00-00-022A
 */
import { arred, type ModalidadeSaldo, type Parametros, type Proposta } from './logic';

/** Máximo da tela; acima de 4 é fora do padrão e pede aprovação (excecao.ts). */
export const MAX_VEZES_ENTRADA = 10;
export const DIAS_ENTRE_PARCELAS_ENTRADA = 30;

export type SituacaoExcecao = 'pendente' | 'aprovada' | 'recusada';

/** O que foi pedido (e, aprovado, o limite do que vale): a foto da condição no pedido. */
export interface ExcecaoPagamento {
  readonly situacao: SituacaoExcecao;
  readonly pedidoPor: string;
  readonly decididoPor?: string | undefined;
  readonly motivo?: string | undefined;
  /** Parcelas sem juros pedidas (0 = não pediu). */
  readonly semJurosAte: number;
  readonly entradaVezes: number;
  readonly entradaMinima: number;
}

export interface PlanoPagamento {
  /** Entrada combinada em R$; sem valor, cobre o custo de fábrica. */
  readonly entradaValor?: number | undefined;
  /** Desconto digitado em R$ exatos (o % do negócio é o mesmo, arredondado para baixo); sem valor, vale o %. */
  readonly descontoValor?: number | undefined;
  /** Saldo no Pix sem juros mesmo acima do limite dos Parâmetros (fora do padrão: pede aprovação). */
  readonly semJurosForaDoPadrao?: boolean | undefined;
  /** Pedido de aprovação da condição fora do padrão; só o banco muda (funções pedir/decidir). */
  readonly excecao?: ExcecaoPagamento | undefined;
  readonly entradaVezes: number;
  readonly dataPedidoFabrica: string; // ISO (data)
  readonly contaEntradaId: string;
  readonly modalidade: ModalidadeSaldo;
  readonly parcelasSaldo: number;
  readonly diaVencimento: number;
  readonly contaSaldoId: string;
  /** Faturamento: % do valor que sai em nota fiscal (100 = nota integral). Informado no fechamento do contrato. */
  readonly notaFiscalPct?: number | undefined;
  /** Parâmetros (markup, juros, taxas) congelados na emissão do contrato: mudar os Parâmetros depois não mexe no que foi assinado. */
  readonly parametros?: Parametros | undefined;
}

export interface Parcela {
  readonly numero: number;
  readonly grupo: 'entrada' | 'saldo';
  readonly vencimento: string; // ISO (data)
  readonly valor: number;
  readonly contaId: string;
}

const iso = (d: Date): string => d.toISOString().slice(0, 10);

function somarDias(dataIso: string, dias: number): string {
  const d = new Date(`${dataIso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return iso(d);
}

/** Mesmo dia do mês, `meses` à frente (dia limitado a 28 no plano). */
function mesDepois(dataIso: string, meses: number, dia: number): string {
  const d = new Date(`${dataIso}T12:00:00Z`);
  return iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + meses, dia, 12)));
}

/** Divide um valor em n partes de centavos inteiros; a última absorve o arredondamento. */
export function dividir(valor: number, n: number): number[] {
  const parte = Math.floor((valor * 100) / n) / 100;
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? arred(valor - parte * (n - 1)) : parte));
}

function validarPlano(plano: PlanoPagamento): void {
  if (!Number.isInteger(plano.entradaVezes) || plano.entradaVezes < 1 || plano.entradaVezes > MAX_VEZES_ENTRADA) {
    throw new RangeError(`A entrada vai de 1 a ${MAX_VEZES_ENTRADA} vezes.`);
  }
  if (!Number.isInteger(plano.diaVencimento) || plano.diaVencimento < 1 || plano.diaVencimento > 28) {
    throw new RangeError('O dia de vencimento vai de 1 a 28.');
  }
}

/** Entrada a partir da assinatura (+30, +60, +90); saldo no mês seguinte à última parcela da entrada. */
export function cronograma(p: Proposta, plano: PlanoPagamento, assinaturaIso: string): Parcela[] {
  validarPlano(plano);
  const entrada = dividir(p.entrada, plano.entradaVezes).map((valor, i): Parcela => ({
    numero: i + 1, grupo: 'entrada', vencimento: somarDias(assinaturaIso, i * DIAS_ENTRE_PARCELAS_ENTRADA), valor, contaId: plano.contaEntradaId,
  }));
  const ultima = entrada[entrada.length - 1]?.vencimento ?? assinaturaIso;
  const totalSaldo = arred(p.saldo + p.juros);
  const saldo = p.saldo <= 0 ? [] : Array.from({ length: p.parcelas }, (_, i): Parcela => ({
    numero: i + 1, grupo: 'saldo', vencimento: mesDepois(ultima, i + 1, plano.diaVencimento),
    valor: i === p.parcelas - 1 ? arred(totalSaldo - p.valorParcela * (p.parcelas - 1)) : p.valorParcela, contaId: plano.contaSaldoId,
  }));
  return [...entrada, ...saldo];
}

/** Aviso quando alguma parcela da entrada vence depois do pedido à fábrica. */
export function entradaDepoisDoPedido(parcelas: readonly Parcela[], dataPedidoFabrica: string): boolean {
  return parcelas.some((x) => x.grupo === 'entrada' && x.vencimento > dataPedidoFabrica);
}
