/**
 * DMC:    FTT-30-00-60-700A
 * Título: Comercial › Base › Testes dos funis, recuar e avançar
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { NEGOCIOS_EXEMPLO } from './exemplos';
import { codigoDoNegocio, doFunil, etapasDoFunil, etapaVizinha } from './funis';
import type { Negocio } from './schemas';

const primeiro = NEGOCIOS_EXEMPLO[0];
if (!primeiro) throw new Error('Exemplos vazios');
const base: Negocio = { ...primeiro, id: 'n7', tipo: 'planejados', etapa: 'projeto', situacao: 'aberto', contrato: undefined, aprovacao: undefined };

describe('funis', () => {
  it('nutrição mostra só a coluna de nutrição, dos dois tipos', () => {
    expect(etapasDoFunil('nutricao')).toEqual(['nutricao']);
    expect(doFunil({ ...base, tipo: 'soltos', etapa: 'nutricao' }, 'nutricao')).toBe(true);
    expect(doFunil(base, 'nutricao')).toBe(false);
  });
  it('perdido não aparece em nenhum funil', () => {
    expect(doFunil({ ...base, situacao: 'perdido' }, 'todos')).toBe(false);
  });
  it('recua e avança uma etapa', () => {
    expect(etapaVizinha(base, 'recuar')).toBe('briefing');
    expect(etapaVizinha(base, 'avancar')).toBe('apresentacao');
    expect(etapaVizinha({ ...base, etapa: 'lead' }, 'recuar')).toBeNull();
  });
  it('não avança para Contrato sem contrato emitido', () => {
    expect(etapaVizinha({ ...base, etapa: 'negociacao' }, 'avancar')).toBeNull();
  });
  it('código usa o número do contrato quando existe', () => {
    expect(codigoDoNegocio(base)).toBe('FAT-007');
    expect(codigoDoNegocio({ ...base, contrato: { numero: '00023/2026', emitidoEm: '2026-12-01', emitidoPor: 'X' } })).toBe('00023/2026');
  });
});
