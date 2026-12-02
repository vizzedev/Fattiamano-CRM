/**
 * DMC:    FTT-30-30-00-700A
 * Título: Comercial › Negociação › Testes do cálculo e da leitura do PROMOB
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { calcularProposta, valorParcelaPrice } from './logic';
import { custoDoArquivoDados, lerDetalhes, montarAmbientes } from './promob';

describe('calcularProposta', () => {
  it('aplica o markup 2,75 como na planilha (Living: 28.802,95 → 79.208,11)', () => {
    const p = calcularProposta({ custos: [28802.95], descontoPct: 0, parcelas: 1, comArquiteto: false });
    expect(p.tabela).toBe(79208.11);
  });
  it('entrada cobre o custo de fábrica e o saldo fecha o negociado', () => {
    const p = calcularProposta({ custos: [10000, 5000], descontoPct: 10, parcelas: 5, comArquiteto: true });
    expect(p.entrada).toBe(15000);
    expect(p.entrada + p.saldo).toBeCloseTo(p.negociado, 2);
    expect(p.juros).toBe(0);
  });
  it('cobra juros acima de 5 parcelas', () => {
    const p = calcularProposta({ custos: [10000], descontoPct: 0, parcelas: 10, comArquiteto: false });
    expect(p.juros).toBeGreaterThan(0);
    expect(p.totalCliente).toBeCloseTo(p.negociado + p.juros, 2);
  });
  it('recusa desconto e parcelas fora da faixa', () => {
    expect(() => calcularProposta({ custos: [1], descontoPct: 120, parcelas: 1, comArquiteto: false })).toThrow(RangeError);
    expect(() => calcularProposta({ custos: [1], descontoPct: 0, parcelas: 0, comArquiteto: false })).toThrow(RangeError);
  });
  it('parcela Price confere com a fórmula', () => {
    expect(valorParcelaPrice(1000, 10, 1)).toBeCloseTo(105.58, 2);
  });
});

describe('PROMOB', () => {
  it('lê o Total do arquivo de dados', () => {
    expect(custoDoArquivoDados('Cliente: X\n1    1   ABC  Item  0x0x0   110.00\nTotal: 20697,36263\n')).toBe(20697.36);
  });
  it('soma os itens quando não há Total', () => {
    expect(custoDoArquivoDados('1    1   A  Item  0x0x0   110.00\n2    1   B  Item  0x0x0   40.50\n')).toBe(150.5);
  });
  it('lê detalhes na ordem cliente, endereço, projetista, vendedora, arquiteto', () => {
    expect(lerDetalhes('Ana\r\nRua 1\r\nLeo\r\nBia\r\nStudio').arquiteto).toBe('Studio');
  });
  it('ordena ambientes pelo número do arquivo', () => {
    const a = montarAmbientes([
      { nomeArquivo: '03. Cozinha.txt', dados: 'Total: 10,00', descricao: 'MDP\nCava\nBlum\nINCLUSO: LED' },
      { nomeArquivo: '01. Living.txt', dados: 'Total: 5,00', descricao: '' },
    ]);
    expect(a.map((x) => x.nome)).toEqual(['01. Living', '03. Cozinha']);
    expect(a[1]?.observacao).toBe('INCLUSO: LED');
  });
});
