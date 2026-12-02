/**
 * DMC:    FTT-30-70-70-700A
 * Título: Comercial › Gestão › Testes das comissões por faixa e do RT
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { comissaoDoTotal, comissoesPorVendedora, rtDosArquitetos, type VendaDoMes } from './comissoes';

const venda = (vendedora: string, valor: number, arquiteto = '', rtPct = 0): VendaDoMes => ({ negocioId: `${vendedora}${valor}`, cliente: 'C', vendedora, arquiteto, valor, rtPct });

describe('comissão por faixa', () => {
  it('segue as faixas do app da equipe', () => {
    expect(comissaoDoTotal(24999.99)).toBe(0);
    expect(comissaoDoTotal(25000)).toBe(400);
    expect(comissaoDoTotal(50000)).toBe(400);
    expect(comissaoDoTotal(80000)).toBe(2000);
    expect(comissaoDoTotal(150000)).toBe(4500);
    expect(comissaoDoTotal(250000)).toBe(8750);
    expect(comissaoDoTotal(400000)).toBe(16000);
  });
  it('recusa total negativo', () => {
    expect(() => comissaoDoTotal(-1)).toThrow(RangeError);
  });
  it('soma as vendas do mês de cada vendedora antes de aplicar a faixa', () => {
    const linhas = comissoesPorVendedora([venda('Juliana', 30000), venda('Fernanda', 20000), venda('Juliana', 40000)]);
    expect(linhas.map((l) => [l.vendedora, l.contratos, l.total, l.comissao])).toEqual([['Fernanda', 1, 20000, 0], ['Juliana', 2, 70000, 1750]]);
  });
  it('RT só entra quando há arquiteto', () => {
    expect(rtDosArquitetos([venda('J', 100000, 'Arq. X', 10), venda('J', 50000)]).map((r) => r.valor)).toEqual([10000]);
  });
});
