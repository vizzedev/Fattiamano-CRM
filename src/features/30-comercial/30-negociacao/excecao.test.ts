/**
 * DMC:    FTT-30-30-55-700A
 * Título: Comercial › Negociação › Testes do pagamento fora do padrão
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { aprovacaoCobre, foraDoPadrao, pagamentoLiberado } from './excecao';
import { calcularProposta, PARAMETROS_PADRAO } from './logic';
import type { PlanoPagamento } from './pagamento';

const PLANO: PlanoPagamento = { entradaVezes: 1, dataPedidoFabrica: '2026-12-20', contaEntradaId: 'a', modalidade: 'pix', parcelasSaldo: 5, diaVencimento: 10, contaSaldoId: 'b' };
const proposta = (plano: PlanoPagamento) => calcularProposta({
  custos: [10000], descontoPct: 0, parcelas: plano.parcelasSaldo, comArquiteto: false, entradaValor: plano.entradaValor, modalidade: plano.modalidade, semJurosForaDoPadrao: plano.semJurosForaDoPadrao,
});

describe('pagamento fora do padrão', () => {
  it('dentro do padrão não pede nada', () => {
    expect(foraDoPadrao(PLANO, proposta(PLANO), PARAMETROS_PADRAO).motivos).toEqual([]);
  });

  it('acha as três condições e tira os juros quando sem juros é marcado', () => {
    const plano = { ...PLANO, parcelasSaldo: 10, semJurosForaDoPadrao: true, entradaVezes: 6, entradaValor: 8000 };
    const p = proposta(plano);
    expect(p.juros).toBe(0);
    const f = foraDoPadrao(plano, p, PARAMETROS_PADRAO);
    expect(f.motivos).toHaveLength(3);
    expect(f.pedido).toEqual({ semJurosAte: 10, entradaVezes: 6, entradaMinima: 8000 });
  });

  it('aprovado vale enquanto a condição couber no que foi aprovado', () => {
    const ex = { situacao: 'aprovada' as const, pedidoPor: 'Cristina', semJurosAte: 10, entradaVezes: 6, entradaMinima: 8000 };
    expect(aprovacaoCobre(ex, { semJurosAte: 8, entradaVezes: 5, entradaMinima: 9000 })).toBe(true);
    expect(aprovacaoCobre(ex, { semJurosAte: 12, entradaVezes: 6, entradaMinima: 8000 })).toBe(false);
    expect(aprovacaoCobre(ex, { semJurosAte: 10, entradaVezes: 6, entradaMinima: 7000 })).toBe(false);
    expect(aprovacaoCobre({ ...ex, situacao: 'pendente' }, { semJurosAte: 0, entradaVezes: 5, entradaMinima: 10000 })).toBe(false);
  });

  it('vendedor precisa de aprovação; gerente e diretoria, não', () => {
    const plano = { ...PLANO, entradaVezes: 6 };
    const p = proposta(plano);
    expect(pagamentoLiberado(plano, p, PARAMETROS_PADRAO, 'vendedor')).toBe(false);
    expect(pagamentoLiberado(plano, p, PARAMETROS_PADRAO, 'gerente_comercial')).toBe(true);
    const aprovado = { ...plano, excecao: { situacao: 'aprovada' as const, pedidoPor: 'x', semJurosAte: 0, entradaVezes: 6, entradaMinima: 10000 } };
    expect(pagamentoLiberado(aprovado, p, PARAMETROS_PADRAO, 'vendedor')).toBe(true);
  });
});
