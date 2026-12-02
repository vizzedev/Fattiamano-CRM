/**
 * DMC:    FTT-30-60-10-700A
 * Título: Comercial › Contrato › Testes da forma de pagamento e do memorial
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { CONFIGURACAO_EXEMPLO, NEGOCIOS_EXEMPLO } from '../00-base/exemplos';
import type { Parcela } from '../30-negociacao/pagamento';
import { dataPorExtenso, formaDePagamento, memorial } from './logic';

describe('contrato', () => {
  it('escreve a data por extenso', () => {
    expect(dataPorExtenso('2026-11-28')).toBe('28 de novembro de 2026');
  });
  it('entrada única no ato da assinatura, com a conta', () => {
    const p: Parcela[] = [{ numero: 1, grupo: 'entrada', vencimento: '2026-12-02', valor: 1000, contaId: 'cb1' }];
    const l = formaDePagamento(p, CONFIGURACAO_EXEMPLO.contas, 'pix');
    expect(l[0]).toContain('Entrada (Ato da assinatura)');
    expect(l[0]).toContain('mil reais');
    expect(l.some((x) => x.startsWith('Agência:'))).toBe(true);
  });
  it('memorial soma exatamente o valor negociado', () => {
    const n = NEGOCIOS_EXEMPLO[0];
    if (!n) throw new Error('sem exemplo');
    const m = memorial(n.ambientes, 255512.99);
    expect(m.reduce((s, x) => s + x.valor, 0)).toBeCloseTo(255512.99, 2);
    expect(m).toHaveLength(n.ambientes.length);
  });
});
