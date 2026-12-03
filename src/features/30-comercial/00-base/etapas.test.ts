/**
 * DMC:    FTT-30-00-20-700A
 * Título: Comercial › Base › Testes de status, próxima ação e agenda
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { impedimentoDoStatus, responsavelDaEtapa, statusDoNegocio, textoResponsavel } from './etapas';
import { NEGOCIOS_EXEMPLO, RESPONSAVEIS_PADRAO } from './exemplos';
import { inicioDaSemana, linkGoogleAgenda } from './google-agenda';
import { acaoPrincipal, tarefasDoDia } from './proxima-acao';
import type { Compromisso, Negocio } from './schemas';

const primeiro = NEGOCIOS_EXEMPLO[0];
if (!primeiro) throw new Error('Exemplos vazios');
const base: Negocio = { ...primeiro, etapa: 'lead', status: 'novo', etapaDesde: '2026-12-01', compromissos: [], situacao: 'aberto', aprovacao: undefined, contrato: undefined, assinadoEm: undefined };
const comp = (tipo: Compromisso['tipo'], status: Compromisso['status'], inicio = '2026-12-10T14:00'): Compromisso => ({ id: `${tipo}-${status}`, tipo, status, inicio, duracaoMin: 60, local: 'Showroom', responsavel: 'Cristina', observacao: '' });
const HOJE = '2026-12-09T12:00:00Z';

describe('statusDoNegocio', () => {
  it('etapa com compromisso sem agendamento fica "a agendar"', () => {
    expect(statusDoNegocio({ ...base, etapa: 'visita' })).toBe('a_agendar');
  });
  it('usa o último compromisso do tipo da etapa', () => {
    const n: Negocio = { ...base, etapa: 'apresentacao', compromissos: [comp('apresentacao', 'realizado'), comp('apresentacao', 'agendado')] };
    expect(statusDoNegocio(n)).toBe('agendado');
  });
  it('negociação e contrato são calculados', () => {
    expect(statusDoNegocio({ ...base, etapa: 'negociacao', aprovacao: { descontoPct: 9, situacao: 'pendente', pedidoPor: 'X' } })).toBe('aguardando_aprovacao');
    expect(statusDoNegocio({ ...base, etapa: 'contrato' })).toBe('a_emitir');
    expect(statusDoNegocio({ ...base, etapa: 'contrato', assinadoEm: '2026-12-01' })).toBe('assinado');
  });
});

describe('acaoPrincipal', () => {
  const casos: readonly [Partial<Negocio>, string][] = [
    [{ status: 'novo' }, 'registrar_contato'],
    [{ status: 'em_contato' }, 'qualificar'],
    [{ status: 'qualificado' }, 'agendar'],
    [{ etapa: 'visita' }, 'agendar'],
    [{ etapa: 'visita', compromissos: [comp('visita', 'agendado', '2026-12-12T10:00')] }, 'confirmar'],
    [{ etapa: 'visita', compromissos: [comp('visita', 'agendado', '2026-12-09T10:00')] }, 'realizar'],
    [{ etapa: 'visita', compromissos: [comp('visita', 'realizado')] }, 'classificar'],
    [{ etapa: 'visita', compromissos: [comp('visita', 'nao_compareceu')] }, 'reagendar'],
    [{ etapa: 'projeto', status: 'pronto' }, 'agendar_apresentacao'],
    [{ etapa: 'apresentacao', compromissos: [comp('apresentacao', 'realizado')] }, 'depois_apresentacao'],
    [{ etapa: 'negociacao' }, 'abrir_mesa'],
    [{ etapa: 'contrato' }, 'emitir_contrato'],
    [{ etapa: 'nutricao' }, 'retomar'],
  ];
  it.each(casos)('%o → %s', (mudanca, esperado) => {
    expect(acaoPrincipal({ ...base, ...mudanca }, HOJE)?.id).toBe(esperado);
  });
  it('contrato assinado não tem próximo passo', () => {
    expect(acaoPrincipal({ ...base, etapa: 'contrato', assinadoEm: '2026-12-01' }, HOJE)).toBeNull();
  });
});

describe('tarefasDoDia', () => {
  it('lista compromisso de hoje, confirmação de amanhã e atrasos primeiro', () => {
    const negocios: Negocio[] = [
      { ...base, id: 'a', etapa: 'visita', compromissos: [comp('visita', 'agendado', '2026-12-09T14:00')] },
      { ...base, id: 'b', etapa: 'briefing', compromissos: [comp('briefing', 'agendado', '2026-12-10T09:00')] },
      { ...base, id: 'c' },
    ];
    const t = tarefasDoDia(negocios, HOJE, (n) => (n.id === 'c' ? 'Parado há 8 dias' : null));
    expect(t.map((x) => x.negocioId)).toEqual(['c', 'a', 'b']);
    expect(t[1]?.hora).toBe('14:00');
    expect(t[2]?.texto).toBe('Confirmar briefing de amanhã');
  });
});

describe('agenda', () => {
  it('link do Google Agenda leva início, fim e fuso da loja', () => {
    const url = new URL(linkGoogleAgenda(comp('visita', 'agendado', '2026-12-31T23:30'), 'Visita', ''));
    expect(url.searchParams.get('dates')).toBe('20261231T233000/20270101T003000');
    expect(url.searchParams.get('ctz')).toBe('America/Campo_Grande');
  });
  it('semana começa na segunda-feira', () => {
    expect(inicioDaSemana('2026-12-02', 0)).toBe('2026-11-30');
    expect(inicioDaSemana('2026-12-06', 1)).toBe('2026-12-07');
  });
});

describe('responsavelDaEtapa', () => {
  it('briefing e projeto ficam com a projetista do negócio; visita com a vendedora', () => {
    const n: Negocio = { ...base, vendedora: 'Cristina', projetista: 'Gabriel' };
    expect(responsavelDaEtapa({ ...n, etapa: 'projeto' }, RESPONSAVEIS_PADRAO)).toEqual({ papel: 'projetista', nome: 'Gabriel' });
    expect(responsavelDaEtapa({ ...n, etapa: 'visita' }, RESPONSAVEIS_PADRAO)).toEqual({ papel: 'vendedor', nome: 'Cristina' });
  });
  it('avisa quando falta a pessoa e respeita a configuração da diretoria', () => {
    expect(textoResponsavel(responsavelDaEtapa({ ...base, etapa: 'briefing', projetista: '' }, RESPONSAVEIS_PADRAO))).toBe('Projetista a definir');
    expect(textoResponsavel(responsavelDaEtapa({ ...base, etapa: 'negociacao' }, { ...RESPONSAVEIS_PADRAO, negociacao: 'gerente_comercial' }))).toBe('Gerente comercial');
  });
});

describe('impedimentoDoStatus', () => {
  const visita: Negocio = { ...base, etapa: 'visita', compromissos: [comp('visita', 'agendado', '2026-12-10T14:00')] };
  it('não marca realizado antes do horário do compromisso', () => {
    expect(impedimentoDoStatus(visita, 'realizado', '2026-12-09T12:00')).toContain('10/12 às 14:00');
    expect(impedimentoDoStatus(visita, 'realizado', '2026-12-10T14:30')).toBe('');
  });
  it('projeto pronto exige o PROMOB importado', () => {
    expect(impedimentoDoStatus({ ...base, etapa: 'projeto', versaoProjeto: 0 }, 'pronto', HOJE)).toContain('PROMOB');
    expect(impedimentoDoStatus({ ...base, etapa: 'projeto', versaoProjeto: 1 }, 'pronto', HOJE)).toBe('');
  });
});
