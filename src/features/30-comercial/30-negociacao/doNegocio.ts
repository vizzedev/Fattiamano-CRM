/**
 * DMC:    FTT-30-30-70-200A
 * Título: Comercial › Negociação › Proposta e DRE a partir de um negócio
 * BREX:   FTT-00-00-00-022A
 */
import type { Negocio } from '../00-base/schemas';
import { MAX_PARCELAS_CARTAO } from './cartao';
import { dreDoNegocio, type Dre } from './dre';
import { pagamentoLiberado } from './excecao';
import { faixaDoTotal, comissaoDoTotal } from '../70-gestao/comissoes';
import { arred, calcularProposta, type EntradaProposta, type Parametros, type Proposta } from './logic';

export function entradaDoNegocio(n: Negocio): EntradaProposta {
  return {
    custos: n.ambientes.filter((a) => a.ativo).map((a) => a.custoFabrica),
    descontoPct: n.descontoPct,
    descontoValor: n.pagamento.descontoValor,
    parcelas: n.pagamento.modalidade === 'cartao' ? Math.min(n.pagamento.parcelasSaldo, MAX_PARCELAS_CARTAO) : n.pagamento.parcelasSaldo,
    comArquiteto: n.arquiteto !== '',
    entradaValor: n.pagamento.entradaValor,
    modalidade: n.pagamento.modalidade,
    semJurosForaDoPadrao: n.pagamento.semJurosForaDoPadrao,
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

/** Comissão da vendedora pela faixa do mês: soma este negócio aos contratos que ela já fechou no mês. */
export interface ComissaoNoMes {
  readonly pctEfetivo: number;
  readonly faixa: string;
}

export function comissaoDaVendedoraNoMes(n: Negocio, negocios: readonly Negocio[], p: Parametros, mesAtual: string): ComissaoNoMes {
  const mes = n.contrato?.emitidoEm.slice(0, 7) ?? mesAtual;
  const valor = (x: Negocio): number => propostaDoNegocio(x, p)?.negociado ?? 0;
  const outros = negocios.filter((x) => x.id !== n.id && x.vendedora === n.vendedora && x.situacao !== 'perdido' && x.contrato?.emitidoEm.startsWith(mes));
  const total = outros.reduce((s, x) => s + valor(x), 0) + valor(n);
  if (total <= 0) return { pctEfetivo: 0, faixa: faixaDoTotal(0).rotulo };
  return { pctEfetivo: arred((comissaoDoTotal(total) / total) * 100), faixa: faixaDoTotal(total).rotulo };
}

/** DRE do negócio (sempre com proposta: sem ambientes, os valores ficam zerados). Com a faixa do mês, a comissão da vendedora segue a tela Comissões. */
export function dreDe(n: Negocio, p: Parametros, noMes?: ComissaoNoMes): Dre {
  const base = parametrosDoNegocio(n, p);
  const nota = n.pagamento.notaFiscalPct;
  if (!noMes) return dreDoNegocio(entradaDoNegocio(n), base, '', nota);
  return dreDoNegocio(entradaDoNegocio(n), { ...base, comissaoVendedoraPct: noMes.pctEfetivo }, `faixa do mês: ${noMes.faixa}`, nota);
}

/** Pagamento dentro do padrão, ou fora dele com aprovação (ou de quem aprova): libera orçamento e contrato. */
export function pagamentoLiberadoDoNegocio(n: Negocio, atuais: Parametros, papel: string): boolean {
  if (n.contrato) return true;
  const p = propostaDoNegocio(n, atuais);
  return p === null || pagamentoLiberado(n.pagamento, p, parametrosDoNegocio(n, atuais), papel);
}
