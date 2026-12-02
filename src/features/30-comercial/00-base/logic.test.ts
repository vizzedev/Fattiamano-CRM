/**
 * DMC:    FTT-30-00-00-700A
 * Título: Comercial › Base › Testes das regras do funil
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { NEGOCIOS_EXEMPLO } from './exemplos';
import { alertaDoNegocio, DIAS_ALERTA_PARADO, podeMoverPara } from './logic';
import type { Negocio } from './schemas';

const primeiro = NEGOCIOS_EXEMPLO[0];
if (!primeiro) throw new Error('Exemplos vazios');
const base: Negocio = { ...primeiro, etapa: 'contato', situacao: 'aberto', aprovacao: undefined, proximoContato: '2026-12-10', ultimoContato: '2026-12-01' };

describe('alertaDoNegocio', () => {
  it('avisa parado a partir de 3 dias sem contato', () => {
    expect(DIAS_ALERTA_PARADO).toBe(3);
    expect(alertaDoNegocio(base, '2026-12-03T12:00:00Z')).toBeNull();
    expect(alertaDoNegocio(base, '2026-12-04T12:00:00Z')).toEqual({ tipo: 'parado', dias: 3 });
  });
  it('aprovação pendente tem prioridade', () => {
    const n: Negocio = { ...base, aprovacao: { descontoPct: 10, situacao: 'pendente', pedidoPor: 'X' } };
    expect(alertaDoNegocio(n, '2026-12-20T00:00:00Z')).toEqual({ tipo: 'aprovacao' });
  });
  it('negócio perdido não gera alerta', () => {
    expect(alertaDoNegocio({ ...base, situacao: 'perdido' }, '2026-12-20T00:00:00Z')).toBeNull();
  });
});

describe('podeMoverPara', () => {
  it('não fecha sem ambientes', () => {
    expect(podeMoverPara({ ...base, ambientes: [] }, 'fechamento').ok).toBe(false);
  });
  it('não fecha com desconto pendente', () => {
    const n: Negocio = { ...base, aprovacao: { descontoPct: 10, situacao: 'pendente', pedidoPor: 'X' } };
    expect(podeMoverPara(n, 'fechamento').ok).toBe(false);
  });
  it('recusa etapa de outro funil', () => {
    expect(podeMoverPara({ ...base, tipo: 'soltos' }, 'congelado').ok).toBe(false);
  });
});
