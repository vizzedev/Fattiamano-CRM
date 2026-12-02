/**
 * DMC:    FTT-30-30-80-700A
 * Título: Comercial › Negociação › Testes da tabela do cartão
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { faixaDoVolume, taxaCartao } from './cartao';
import { calcularProposta, PARAMETROS_PADRAO } from './logic';

describe('tabela do cartão', () => {
  it('escolhe a faixa pelo volume mensal', () => {
    expect(faixaDoVolume(0)).toBe('ate_19k');
    expect(faixaDoVolume(19999)).toBe('ate_19k');
    expect(faixaDoVolume(20000)).toBe('de_20k_a_39k');
    expect(faixaDoVolume(40000)).toBe('de_40k_a_79k');
    expect(faixaDoVolume(80000)).toBe('acima_80k');
  });
  it('lê a taxa de 1x a 12x e recusa fora disso', () => {
    expect(taxaCartao(1, 'acima_80k')).toBe(2.69);
    expect(taxaCartao(12, 'ate_19k')).toBe(12.4);
    expect(() => taxaCartao(13, 'acima_80k')).toThrow(RangeError);
    expect(() => taxaCartao(0, 'acima_80k')).toThrow(RangeError);
  });
  it('no cartão a taxa entra uma vez sobre o saldo, mesmo dentro das parcelas sem juros', () => {
    const p = calcularProposta({ custos: [10000], descontoPct: 0, parcelas: 5, comArquiteto: false, entradaValor: 7500, modalidade: 'cartao' });
    expect(p.saldo).toBe(20000);
    expect(p.juros).toBe(1098); // 5,49% na faixa acima de R$ 80 mil
    expect(p.valorParcela).toBe(4219.6);
    expect(p.totalCliente).toBe(28598);
  });
  it('faixa menor cobra mais', () => {
    const base = { custos: [10000], descontoPct: 0, parcelas: 10, comArquiteto: false, entradaValor: 7500, modalidade: 'cartao' as const };
    const alta = calcularProposta(base, PARAMETROS_PADRAO);
    const baixa = calcularProposta(base, { ...PARAMETROS_PADRAO, volumeCartaoMensal: 10000 });
    expect(baixa.juros).toBeGreaterThan(alta.juros);
  });
  it('no cartão aceita no máximo 12 parcelas', () => {
    expect(() => calcularProposta({ custos: [10000], descontoPct: 0, parcelas: 18, comArquiteto: false, modalidade: 'cartao' })).toThrow(RangeError);
  });
});
