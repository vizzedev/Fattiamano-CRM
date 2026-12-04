/**
 * DMC:    FTT-30-10-05-700A
 * Título: Comercial › Funil › Testes do contexto na URL, das colunas por status e da regra de mudar de etapa
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { NEGOCIOS_EXEMPLO } from '../00-base/exemplos';
import { checarMudancaDeEtapa } from '../00-base/logic';
import { ETAPAS_PLANEJADOS, type Compromisso, type Negocio } from '../00-base/schemas';
import { etapaDaRota, FAIXAS_DA_ETAPA, faixaDoNegocio, impedimentoDaFaixa, lerContexto, paramsDoContexto, somarDias, vizinhasNoFunil } from './logic';

const primeiro = NEGOCIOS_EXEMPLO[0];
if (!primeiro) throw new Error('Exemplos vazios');
const base: Negocio = { ...primeiro, tipo: 'planejados', etapa: 'lead', status: 'novo', compromissos: [], situacao: 'aberto', aprovacao: undefined, contrato: undefined, retomarEm: undefined };
const comp = (status: Compromisso['status']): Compromisso => ({ id: 'c', tipo: 'visita', status, inicio: '2026-12-10T10:00', duracaoMin: 60, local: 'Loja', responsavel: 'X', observacao: '' });
const HOJE = '2026-12-04';

describe('contexto na URL', () => {
  it('lê funil, pessoa e visão, e volta ao padrão quando falta ou vem errado', () => {
    expect(lerContexto(new URLSearchParams('funil=soltos&pessoa=Gabriel&visao=tabela'), 'kanban')).toEqual({ funil: 'soltos', pessoa: 'Gabriel', visao: 'tabela' });
    expect(lerContexto(new URLSearchParams('funil=xyz&visao=grade'), 'tabela')).toEqual({ funil: 'planejados', pessoa: '', visao: 'tabela' });
  });
  it('ida e volta: escrever e ler dá o mesmo contexto', () => {
    const c = { funil: 'todos', pessoa: 'Ana Flávia', visao: 'kanban' } as const;
    expect(lerContexto(paramsDoContexto(c), 'tabela')).toEqual(c);
  });
  it('o funil padrão não entra no link', () => {
    expect(paramsDoContexto({ funil: 'planejados', pessoa: '', visao: 'kanban' }).toString()).toBe('visao=kanban');
  });
  it('só aceita as 9 etapas na rota', () => {
    expect(etapaDaRota('projeto')).toBe('projeto');
    expect(etapaDaRota('pipeline')).toBeUndefined();
    expect(etapaDaRota(undefined)).toBeUndefined();
  });
});

describe('colunas por status do workspace', () => {
  it('toda etapa tem pelo menos duas colunas, sem ids repetidos', () => {
    for (const e of ETAPAS_PLANEJADOS) {
      const ids = FAIXAS_DA_ETAPA[e].map((f) => f.id);
      expect(ids.length).toBeGreaterThanOrEqual(2);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
  it('todo negócio cai numa coluna que existe na etapa dele', () => {
    for (const n of NEGOCIOS_EXEMPLO) {
      const ids = FAIXAS_DA_ETAPA[n.etapa].map((f) => f.id);
      expect(ids).toContain(faixaDoNegocio(n, HOJE));
    }
  });
  it('compromisso agendado, confirmado e remarcado ficam juntos; não compareceu e cancelado também', () => {
    const v = { ...base, etapa: 'visita' } as const;
    expect(faixaDoNegocio({ ...v, compromissos: [comp('confirmado')] }, HOJE)).toBe('agendado');
    expect(faixaDoNegocio({ ...v, compromissos: [comp('remarcado')] }, HOJE)).toBe('agendado');
    expect(faixaDoNegocio({ ...v, compromissos: [comp('cancelado')] }, HOJE)).toBe('nao_aconteceu');
    expect(faixaDoNegocio(v, HOJE)).toBe('a_agendar');
  });
  it('nutrição separa por data de retomar', () => {
    const n = { ...base, etapa: 'nutricao' } as const;
    expect(faixaDoNegocio(n, HOJE)).toBe('agora');
    expect(faixaDoNegocio({ ...n, retomarEm: '2026-12-04' }, HOJE)).toBe('agora');
    expect(faixaDoNegocio({ ...n, retomarEm: '2026-12-11' }, HOJE)).toBe('semana');
    expect(faixaDoNegocio({ ...n, retomarEm: '2026-12-12' }, HOJE)).toBe('depois');
  });
  it('não deixa soltar em colunas calculadas e só assina contrato emitido', () => {
    const neg = { ...base, etapa: 'negociacao' } as const;
    const aprovado = FAIXAS_DA_ETAPA.negociacao.find((f) => f.id === 'aprovado');
    const assinado = FAIXAS_DA_ETAPA.contrato.find((f) => f.id === 'assinado');
    const qualificado = FAIXAS_DA_ETAPA.lead.find((f) => f.id === 'qualificado');
    if (!aprovado || !assinado || !qualificado) throw new Error('faixa faltando');
    expect(impedimentoDaFaixa(neg, aprovado, HOJE)).not.toBe('');
    expect(impedimentoDaFaixa({ ...base, etapa: 'contrato' }, assinado, HOJE)).not.toBe('');
    expect(impedimentoDaFaixa({ ...base, etapa: 'contrato', contrato: { numero: '00001/2026', emitidoEm: HOJE, emitidoPor: 'X' } }, assinado, HOJE)).toBe('');
    expect(impedimentoDaFaixa(base, qualificado, HOJE)).toBe('');
  });
  it('conta dias sem depender do fuso', () => {
    expect(somarDias('2026-12-30', 3)).toBe('2027-01-02');
  });
  it('acha as etapas vizinhas no funil escolhido', () => {
    expect(vizinhasNoFunil(ETAPAS_PLANEJADOS, 'lead')).toEqual({ antes: undefined, depois: 'visita' });
    expect(vizinhasNoFunil(['lead', 'visita', 'negociacao', 'contrato', 'nutricao'], 'negociacao')).toEqual({ antes: 'visita', depois: 'contrato' });
  });
});

describe('mudar de etapa (Kanban, Tabela, workspace e tela do negócio)', () => {
  it('quem edita avança ou volta uma etapa', () => {
    expect(checarMudancaDeEtapa(base, 'visita', 'vendedor')).toBe('');
    expect(checarMudancaDeEtapa({ ...base, etapa: 'projeto' }, 'briefing', 'projetista')).toBe('');
  });
  it('pular etapas para a frente é só da gestão', () => {
    expect(checarMudancaDeEtapa(base, 'projeto', 'vendedor')).toMatch(/direto/);
    expect(checarMudancaDeEtapa(base, 'projeto', 'projetista')).toMatch(/direto/);
    expect(checarMudancaDeEtapa(base, 'projeto', 'gerente_comercial')).toBe('');
    expect(checarMudancaDeEtapa(base, 'projeto', 'diretoria')).toBe('');
  });
  it('nutrição continua livre, como no menu do card', () => {
    expect(checarMudancaDeEtapa(base, 'nutricao', 'vendedor')).toBe('');
  });
  it('as regras de contrato continuam valendo para a gestão', () => {
    expect(checarMudancaDeEtapa({ ...base, etapa: 'negociacao' }, 'contrato', 'diretoria')).not.toBe('');
  });
});
