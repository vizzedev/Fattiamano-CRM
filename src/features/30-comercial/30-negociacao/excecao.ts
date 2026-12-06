/**
 * DMC:    FTT-30-30-55-200A
 * Título: Comercial › Negociação › Pagamento fora do padrão (sem juros além do limite, entrada menor que a fábrica, entrada em mais de 4x) e a aprovação
 * BREX:   FTT-00-00-00-022A
 *
 * O vendedor pode montar a condição; orçamento e contrato só saem depois que a gerência comercial
 * ou a diretoria aprovar. A aprovação guarda a foto do que foi aprovado e continua valendo enquanto a
 * condição de agora couber nela (mesmas parcelas ou menos, mesmas vezes ou menos, entrada igual ou
 * maior). A mesma conta é feita pelo banco na emissão do contrato (migração 20261206000012).
 */
import type { Parametros, Proposta } from './logic';
import type { ExcecaoPagamento, PlanoPagamento } from './pagamento';

export type { ExcecaoPagamento, SituacaoExcecao } from './pagamento';

/** Até aqui é o padrão; acima disso a entrada dividida precisa de aprovação. */
export const VEZES_ENTRADA_PADRAO = 4;

export interface CondicaoPedida {
  readonly semJurosAte: number;
  readonly entradaVezes: number;
  readonly entradaMinima: number;
}

export interface ForaDoPadrao {
  /** Frases para a tela, uma por condição fora do padrão; vazio = dentro do padrão. */
  readonly motivos: readonly string[];
  readonly pedido: CondicaoPedida;
}

const reais = (v: number): string => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** Sem juros além do limite só conta no Pix e quando as parcelas passam do limite dos Parâmetros. */
export function semJurosForaDoPadrao(plano: PlanoPagamento, parametros: Parametros): boolean {
  return plano.semJurosForaDoPadrao === true && plano.modalidade === 'pix' && plano.parcelasSaldo > parametros.parcelasSemJuros;
}

export function foraDoPadrao(plano: PlanoPagamento, p: Proposta, parametros: Parametros): ForaDoPadrao {
  const semJuros = semJurosForaDoPadrao(plano, parametros);
  const motivos = [
    semJuros ? `Saldo em ${plano.parcelasSaldo}× sem juros (o padrão é até ${parametros.parcelasSemJuros}×)` : '',
    plano.entradaVezes > VEZES_ENTRADA_PADRAO ? `Entrada em ${plano.entradaVezes} vezes (o padrão é até ${VEZES_ENTRADA_PADRAO})` : '',
    p.entrada < p.custoFabrica ? `Entrada de ${reais(p.entrada)}, abaixo do custo de fábrica (${reais(p.custoFabrica)})` : '',
  ].filter(Boolean);
  return { motivos, pedido: { semJurosAte: semJuros ? plano.parcelasSaldo : 0, entradaVezes: plano.entradaVezes, entradaMinima: Math.min(p.entrada, p.custoFabrica) } };
}

/** A aprovação ainda cobre a condição de agora? */
export function aprovacaoCobre(ex: ExcecaoPagamento | undefined, pedido: CondicaoPedida): boolean {
  return ex?.situacao === 'aprovada'
    && pedido.semJurosAte <= ex.semJurosAte
    && pedido.entradaVezes <= Math.max(ex.entradaVezes, VEZES_ENTRADA_PADRAO)
    && pedido.entradaMinima >= ex.entradaMinima - 0.005;
}

/** Quem aprova a condição fora do padrão (e, por isso, já pode fechar sem pedir). */
export const APROVA_EXCECAO: ReadonlySet<string> = new Set(['diretoria', 'gerente_comercial']);

/** Pode sair orçamento e contrato com esta condição? */
export function pagamentoLiberado(plano: PlanoPagamento, p: Proposta, parametros: Parametros, papel: string): boolean {
  const f = foraDoPadrao(plano, p, parametros);
  return f.motivos.length === 0 || APROVA_EXCECAO.has(papel) || aprovacaoCobre(plano.excecao, f.pedido);
}
