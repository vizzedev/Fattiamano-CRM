/**
 * DMC:    FTT-30-00-10-730A
 * Título: Comercial › Base › Testes das automações da agenda, da nutrição, do PROMOB e da aprovação
 * BREX:   FTT-00-00-00-022A
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { agendar, classificarVisita, DIAS_NUTRICAO, DIAS_PRAZO_PROJETO, emDias, irPara, mudarStatusCompromisso } from './acoes-agenda';
import { ajustarProposta, apresentarVersao, decidirAprovacao, pedirAprovacao, trocarAmbientes } from './acoes-negocio';
import { NEGOCIOS_EXEMPLO } from './exemplos';
import type { Negocio } from './schemas';
import { definir, lerEstado } from './store';

const primeiro = NEGOCIOS_EXEMPLO[0];
if (!primeiro) throw new Error('Exemplos vazios');
const base: Negocio = { ...primeiro, id: 't1', etapa: 'visita', tipo: 'planejados', projetista: '', compromissos: [], situacao: 'aberto', aprovacao: undefined, descontoPct: 0 };
const neg = (): Negocio => {
  const n = lerEstado().negocios.find((x) => x.id === 't1');
  if (!n) throw new Error('sumiu');
  return n;
};
const AG = { inicio: '2026-12-10T15:00', local: 'Loja', responsavel: 'Gabriel', observacao: '' };

beforeEach(() => definir((e) => ({ ...e, negocios: [base] })));

describe('automações da agenda', () => {
  it('visita classificada "segue": planejados vão para briefing, soltos para negociação', () => {
    classificarVisita('t1', 'avancar', 'T');
    expect(neg().etapa).toBe('briefing');
    definir((e) => ({ ...e, negocios: [{ ...base, tipo: 'soltos' }] }));
    classificarVisita('t1', 'avancar', 'T');
    expect(neg().etapa).toBe('negociacao');
  });
  it('visita sem potencial marca o negócio como perdido', () => {
    classificarVisita('t1', 'sem_potencial', 'T');
    expect([neg().situacao, neg().motivoPerda]).toEqual(['perdido', 'Sem potencial']);
  });
  it('agendar briefing sem projetista põe quem conduz como projetista', () => {
    agendar('t1', 'briefing', AG, 'T');
    expect([neg().etapa, neg().projetista]).toEqual(['briefing', 'Gabriel']);
  });
  it('briefing com alguém que não é projetista não troca a projetista do negócio', () => {
    definir((e) => ({ ...e, negocios: [{ ...base, projetista: 'Letícia' }] }));
    agendar('t1', 'briefing', { ...AG, responsavel: 'Vendedora que não é projetista' }, 'T');
    expect(neg().projetista).toBe('Letícia');
  });
  it(`briefing realizado vai para Projeto com prazo de ${DIAS_PRAZO_PROJETO} dias`, () => {
    agendar('t1', 'briefing', AG, 'T');
    mudarStatusCompromisso('t1', 'realizado', 'T');
    expect([neg().etapa, neg().prazoProjeto]).toEqual(['projeto', emDias(DIAS_PRAZO_PROJETO)]);
  });
  it('visita feita nos planejados vale para os móveis soltos do mesmo cliente', () => {
    const soltos: Negocio = { ...base, id: 't2', tipo: 'soltos', etapa: 'lead' };
    definir((e) => ({ ...e, negocios: [base, soltos] }));
    agendar('t1', 'visita', AG, 'T');
    mudarStatusCompromisso('t1', 'realizado', 'T');
    const outro = lerEstado().negocios.find((x) => x.id === 't2');
    expect([outro?.etapa, outro?.compromissos.at(-1)?.status]).toEqual(['visita', 'realizado']);
  });
  it(`nutrição marca a retomada em ${DIAS_NUTRICAO} dias`, () => {
    irPara('t1', 'nutricao', 'T');
    expect(neg().retomarEm).toBe(emDias(DIAS_NUTRICAO));
  });
});

describe('automações da negociação', () => {
  it('importar de novo antes de apresentar fica na mesma versão e derruba a aprovação', () => {
    definir((e) => ({ ...e, negocios: [{ ...base, versaoProjeto: 2, aprovacao: { descontoPct: 8, situacao: 'aprovada', pedidoPor: 'X' } }] }));
    trocarAmbientes('t1', [], 'T');
    expect([neg().versaoProjeto, neg().aprovacao]).toEqual([2, undefined]);
  });
  it('depois de apresentada, a importação abre a próxima versão (R+1)', () => {
    definir((e) => ({ ...e, negocios: [{ ...base, versaoProjeto: 2, ambientes: [{ id: 'a', ordem: 1, nome: 'Sala', custoFabrica: 100, cor: '', puxador: '', ferragem: '', observacao: '', ativo: true }] }] }));
    apresentarVersao('t1', 275, 'T');
    expect(neg().versoes?.map((v) => [v.versao, v.situacao, v.ambientes.length])).toEqual([[2, 'apresentada', 1]]);
    trocarAmbientes('t1', [], 'T');
    expect(neg().versaoProjeto).toBe(3);
    apresentarVersao('t1', 300, 'T');
    expect(neg().versoes?.map((v) => v.situacao)).toEqual(['substituida', 'apresentada']);
  });
  it('subir o desconto depois de aprovado derruba a aprovação; baixar mantém', () => {
    ajustarProposta('t1', 'T', { descontoPct: 8 });
    pedirAprovacao('t1', 'T');
    decidirAprovacao('t1', true, 'G');
    ajustarProposta('t1', 'T', { descontoPct: 7 });
    expect(neg().aprovacao?.situacao).toBe('aprovada');
    ajustarProposta('t1', 'T', { descontoPct: 9 });
    expect(neg().aprovacao).toBeUndefined();
  });
});
