/**
 * DMC:    FTT-30-30-50-700A
 * Título: Comercial › Negociação › Testes do cronograma e do DRE
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { dreDoNegocio } from './dre';
import { calcularProposta } from './logic';
import { cronograma, dividir, entradaDepoisDoPedido, type PlanoPagamento } from './pagamento';

const plano: PlanoPagamento = { entradaVezes: 2, dataPedidoFabrica: '2026-12-20', contaEntradaId: 'fab', modalidade: 'pix', parcelasSaldo: 5, diaVencimento: 10, contaSaldoId: 'loja' };

describe('cronograma', () => {
  const p = calcularProposta({ custos: [10000], descontoPct: 0, parcelas: 5, comArquiteto: false });
  const c = cronograma(p, plano, '2026-12-01');
  it('divide a entrada a cada 30 dias a partir da assinatura', () => {
    expect(c.filter((x) => x.grupo === 'entrada').map((x) => x.vencimento)).toEqual(['2026-12-01', '2026-12-31']);
  });
  it('começa o saldo no mês seguinte à última parcela da entrada, no dia escolhido', () => {
    expect(c.find((x) => x.grupo === 'saldo')?.vencimento).toBe('2027-01-10');
  });
  it('a soma das parcelas fecha o total do cliente', () => {
    expect(c.reduce((s, x) => s + x.valor, 0)).toBeCloseTo(p.totalCliente, 2);
  });
  it('avisa quando a entrada vence depois do pedido à fábrica', () => {
    expect(entradaDepoisDoPedido(c, '2026-12-20')).toBe(true);
  });
  it('fecha os centavos na última parte', () => {
    expect(dividir(100, 3)).toEqual([33.33, 33.33, 33.34]);
  });
  it('entrada combinada em R$ muda o saldo; cartão cobra a taxa própria', () => {
    const pix = calcularProposta({ custos: [10000], descontoPct: 0, parcelas: 10, comArquiteto: false, entradaValor: 5000 });
    const cartao = calcularProposta({ custos: [10000], descontoPct: 0, parcelas: 10, comArquiteto: false, entradaValor: 5000, modalidade: 'cartao' });
    expect(pix.entrada).toBe(5000);
    expect(cartao.juros).toBeGreaterThan(pix.juros);
  });
});

describe('dreDoNegocio', () => {
  it('as linhas somam os custos totais e o RT entra só com arquiteto', () => {
    const d = dreDoNegocio({ custos: [10000], descontoPct: 5, parcelas: 5, comArquiteto: true, rtPct: 8 });
    expect(d.linhas.reduce((s, l) => s + l.valor, 0)).toBeCloseTo(d.proposta.custosTotais, 1);
    expect(d.linhas.find((l) => l.rotulo === 'RT do arquiteto')?.base).toBe('8% da venda');
    expect(dreDoNegocio({ custos: [10000], descontoPct: 5, parcelas: 5, comArquiteto: false }).linhas.some((l) => l.rotulo.startsWith('RT'))).toBe(false);
  });
  it('cobertura da fábrica e markup efetivo', () => {
    const d = dreDoNegocio({ custos: [10000], descontoPct: 0, parcelas: 5, comArquiteto: false });
    expect(d.coberturaFabricaPct).toBe(100);
    expect(d.markupEfetivo).toBe(2.75);
  });
  it('com nota parcial, o imposto incide só sobre a parte com nota e o resultado sobe', () => {
    const e = { custos: [10000], descontoPct: 0, parcelas: 5, comArquiteto: false };
    const cheia = dreDoNegocio(e);
    const meia = dreDoNegocio(e, undefined, '', 50);
    const imposto = (d: typeof cheia) => d.linhas.find((l) => l.rotulo === 'Imposto')?.valor ?? 0;
    expect(imposto(meia)).toBeCloseTo(imposto(cheia) / 2, 2);
    expect(meia.lucro).toBeCloseTo(cheia.lucro + imposto(cheia) / 2, 1);
    expect(meia.linhas.reduce((s, l) => s + l.valor, 0)).toBeCloseTo(meia.proposta.custosTotais, 1);
  });
});
