/**
 * DMC:    FTT-50-00-10-700A
 * Título: Financeiro › Base › Testes dos lançamentos de exemplo
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import type { Obra } from '@/features/40-pos-venda';
import { entradaQuitadaEm, gerarLancamentos, resumoDoMes, situacao } from './lancamentos';

const OBRA: Obra = {
  id: 'o1', codigo: 'PL-1', cliente: 'Cliente', cidade: 'CG', vendedora: 'Paula', projetista: 'Rafael', arquiteto: 'Arq', etapa: 'montagem',
  diasNaEtapa: 1, assinadoEm: '2026-10-01', valorContrato: 100_000, entrada: 40_000, entradaVezes: 2, entradaPagas: 2, saldoVezes: 3, saldoPagas: 0,
  custoFabrica: 38_000, pedidos: [{ numero: 'F-1', ambientes: ['Cozinha'], custo: 38_000, situacao: 'entregue', implantadoEm: '2026-10-15' }],
  frete: { transportadora: 'T', previsao: '2026-11-20', chegada: '2026-11-21' },
  ambientes: [{ nome: 'Cozinha', valorNf: 40_000, situacao: 'concluido', fotos: 3, concluidoEm: '2026-12-02', equipe: 'Equipe A' }],
  posObra: [],
};

describe('financeiro: lançamentos do exemplo', () => {
  const lancs = gerarLancamentos([OBRA], '2026-12-06');
  const de = (c: string) => lancs.filter((l) => l.categoria === c);
  it('parcelas da entrada e do saldo a cada 30 dias, as pagas marcadas', () => {
    expect(de('Entrada').map((l) => [l.vencimento, l.valor, Boolean(l.pagoEm)])).toEqual([['2026-10-01', 20_000, true], ['2026-10-31', 20_000, true]]);
    expect(de('Saldo').map((l) => l.vencimento)).toEqual(['2026-11-30', '2026-12-30', '2027-01-29']);
  });
  it('vendedora e RT no dia 5 do mês seguinte à entrada quitada', () => {
    expect(entradaQuitadaEm(OBRA)).toBe('2026-10-31');
    expect(de('Comissão vendedora')[0]).toMatchObject({ vencimento: '2026-11-05', valor: 3_000 });
    expect(de('RT arquiteto')[0]).toMatchObject({ vencimento: '2026-11-05', valor: 10_000 });
  });
  it('projetistas no dia 5 após a implantação; frete e montagem no dia 5 seguinte', () => {
    expect(de('Comissão projetistas')[0]).toMatchObject({ vencimento: '2026-11-05', valor: 2_000 });
    expect(de('Frete')[0]).toMatchObject({ vencimento: '2026-12-05', valor: 4_940 });
    expect(de('Montagem')[0]).toMatchObject({ vencimento: '2027-01-05', valor: 2_000 });
  });
  it('situação e caixa do mês', () => {
    const saldo1 = de('Saldo')[0];
    expect(saldo1 && situacao(saldo1, '2026-12-06')).toBe('atrasado');
    expect(resumoDoMes(lancs, '2026-12')).toMatchObject({ receberPrevisto: 20_000, recebido: 0, pagarPrevisto: 4_940, pago: 4_940 });
  });
});
