/**
 * DMC:    FTT-40-00-30-700A
 * Título: Pós-venda › Base › Testes das regras da obra
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { OBRAS_EXEMPLO } from './exemplo';
import { checarMovimento, cobertura, dia5DoMesSeguinte, entradaRecebida, fimDosAjustes, progressoMontagem, proximaEtapa, saldoNaFabrica, somarDias } from './logic';
import type { Obra } from './schemas';

function obra(id: string): Obra {
  const o = OBRAS_EXEMPLO.find((x) => x.id === id);
  if (!o) throw new Error(`sem ${id}`);
  return o;
}

describe('pós-venda: regras da obra', () => {
  it('entrada recebida conta só as parcelas pagas', () => {
    expect(entradaRecebida(obra('ex-01'))).toBe(19_000);
    expect(entradaRecebida(obra('ex-02'))).toBe(63_900);
  });
  it('cobertura: abaixo do custo fica vermelha, acima verde', () => {
    expect(cobertura(obra('ex-01'))).toMatchObject({ pct: 55, tom: 'erro' });
    expect(cobertura(obra('ex-02')).tom).toBe('sucesso');
  });
  it('saldo na fábrica = entrada recebida menos pedidos enviados', () => {
    expect(saldoNaFabrica(obra('ex-03'))).toBe(48_650 - 41_900);
    expect(saldoNaFabrica(obra('ex-06'))).toBe(34_600 - 33_800);
  });
  it('dia 5 do mês seguinte vira o ano em dezembro', () => {
    expect(dia5DoMesSeguinte('2026-12-04')).toBe('2027-01-05');
    expect(dia5DoMesSeguinte('2026-11-30')).toBe('2026-12-05');
  });
  it('soma dias atravessando o mês', () => {
    expect(somarDias('2026-10-28', 60)).toBe('2026-12-27');
    expect(fimDosAjustes(obra('ex-08'))).toBe('2026-12-27');
  });
  it('progresso da montagem e etapa seguinte', () => {
    expect(progressoMontagem(obra('ex-06'))).toEqual({ feitos: 1, total: 3 });
    expect(proximaEtapa('frete')).toBe('entrega');
    expect(proximaEtapa('finalizado')).toBe('finalizado');
  });
  it('a obra anda uma etapa por vez e respeita a entrada e o termo', () => {
    expect(checarMovimento(obra('ex-02'), 'conferencia_pi')).toBe('');
    expect(checarMovimento(obra('ex-02'), 'producao')).toMatch(/uma etapa por vez/);
    expect(checarMovimento(obra('ex-02'), 'aguardando_entrada')).toBe('');
    expect(checarMovimento({ ...obra('ex-01'), etapa: 'conferencia_pi' }, 'implantacao')).toMatch(/55%/);
    expect(checarMovimento(obra('ex-07'), 'ajustes')).toMatch(/termo/);
  });
});
