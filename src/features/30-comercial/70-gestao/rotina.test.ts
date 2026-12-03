/**
 * DMC:    FTT-30-70-80-700A
 * Título: Comercial › Gestão › Testes da rotina (prazos e filas)
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { NEGOCIOS_EXEMPLO } from '../00-base/exemplos';
import type { Negocio } from '../00-base/schemas';
import { filaDoPrazo, montarRotina, prazoDoNegocio } from './rotina';

const primeiro = NEGOCIOS_EXEMPLO[0];
if (!primeiro) throw new Error('Exemplos vazios');
const base: Negocio = { ...primeiro, etapa: 'lead', status: 'em_contato', etapaDesde: '2026-12-01', compromissos: [], situacao: 'aberto', bloqueio: undefined };

describe('rotina', () => {
  it('sem compromisso, o prazo é o limite de parado (3 dias)', () => {
    expect(prazoDoNegocio(base)).toBe('2026-12-04');
  });
  it('compromisso pendente define o prazo', () => {
    const n: Negocio = { ...base, etapa: 'visita', compromissos: [{ id: 'v', tipo: 'visita', status: 'agendado', inicio: '2026-12-09T10:00', duracaoMin: 60, local: 'Loja', responsavel: 'X', observacao: '' }] };
    expect(prazoDoNegocio(n)).toBe('2026-12-09');
  });
  it('bloqueio usa a previsão', () => {
    expect(prazoDoNegocio({ ...base, bloqueio: { motivo: 'Outro', previsao: '2026-12-20', proximaAcao: '', desde: '2026-12-01' } })).toBe('2026-12-20');
  });
  it('separa em vencidas, hoje, próximos 3 dias e depois', () => {
    expect(filaDoPrazo('2026-12-01', '2026-12-02T10:00:00Z')).toBe('vencidas');
    expect(filaDoPrazo('2026-12-02', '2026-12-02T10:00:00Z')).toBe('hoje');
    expect(filaDoPrazo('2026-12-05', '2026-12-02T10:00:00Z')).toBe('proximos');
    expect(filaDoPrazo('2026-12-06', '2026-12-02T10:00:00Z')).toBe('depois');
  });
  it('ignora perdidos e conta travados', () => {
    const r = montarRotina([base, { ...base, id: 'x', situacao: 'perdido' }, { ...base, id: 'y', bloqueio: { motivo: 'Outro', previsao: '2026-12-20', proximaAcao: '', desde: '2026-12-01' } }], '2026-12-04T10:00:00Z');
    expect(r.itens).toHaveLength(2);
    expect(r.contagem.hoje).toBe(1);
    expect(r.travados).toHaveLength(1);
  });
});
