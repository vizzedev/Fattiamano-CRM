/**
 * DMC:    FTT-30-30-70-200A
 * Título: Comercial › Negociação › Proposta e DRE a partir de um negócio
 * BREX:   FTT-00-00-00-022A
 */
import type { Negocio } from '../00-base/schemas';
import { MAX_PARCELAS_CARTAO } from './cartao';
import { dreDoNegocio, type Dre } from './dre';
import { calcularProposta, PARAMETROS_PADRAO, type EntradaProposta, type Parametros, type Proposta } from './logic';

export function entradaDoNegocio(n: Negocio): EntradaProposta {
  return {
    custos: n.ambientes.filter((a) => a.ativo).map((a) => a.custoFabrica),
    descontoPct: n.descontoPct,
    parcelas: n.pagamento.modalidade === 'cartao' ? Math.min(n.pagamento.parcelasSaldo, MAX_PARCELAS_CARTAO) : n.pagamento.parcelasSaldo,
    comArquiteto: n.arquiteto !== '',
    entradaValor: n.pagamento.entradaValor,
    modalidade: n.pagamento.modalidade,
    rtPct: n.rtPct,
  };
}

/** Proposta do negócio, ou null quando ainda não há ambientes ativos. */
export function propostaDoNegocio(n: Negocio, p: Parametros = PARAMETROS_PADRAO): Proposta | null {
  return n.ambientes.some((a) => a.ativo) ? calcularProposta(entradaDoNegocio(n), p) : null;
}

export function dreDe(n: Negocio, p: Parametros = PARAMETROS_PADRAO): Dre | null {
  return n.ambientes.some((a) => a.ativo) ? dreDoNegocio(entradaDoNegocio(n), p) : null;
}
