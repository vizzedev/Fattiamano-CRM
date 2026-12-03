/**
 * DMC:    FTT-30-30-70-200A
 * Título: Comercial › Negociação › Proposta e DRE a partir de um negócio
 * BREX:   FTT-00-00-00-022A
 */
import type { Negocio } from '../00-base/schemas';
import { MAX_PARCELAS_CARTAO } from './cartao';
import { dreDoNegocio, type Dre } from './dre';
import { calcularProposta, type EntradaProposta, type Parametros, type Proposta } from './logic';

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

/** Contrato emitido calcula com os parâmetros congelados na emissão; antes disso, com os atuais. */
export function parametrosDoNegocio(n: Negocio, atuais: Parametros): Parametros {
  return n.contrato && n.pagamento.parametros ? n.pagamento.parametros : atuais;
}

/** Proposta do negócio, ou null quando ainda não há ambientes ativos. */
export function propostaDoNegocio(n: Negocio, p: Parametros): Proposta | null {
  return n.ambientes.some((a) => a.ativo) ? calcularProposta(entradaDoNegocio(n), parametrosDoNegocio(n, p)) : null;
}

/** DRE do negócio (sempre com proposta: sem ambientes, os valores ficam zerados). */
export function dreDe(n: Negocio, p: Parametros): Dre {
  return dreDoNegocio(entradaDoNegocio(n), parametrosDoNegocio(n, p));
}
