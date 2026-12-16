/**
 * DMC:    FTT-30-10-05-700A
 * Título: Comercial › Funil › Testes do contexto na URL, das colunas por status e da regra de mudar de etapa
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { NEGOCIOS_EXEMPLO } from '../00-base/exemplos';
import { checarMudancaDeEtapa } from '../00-base/logic';
import { ETAPAS_PLANEJADOS, type Compromisso, type Negocio } from '../00-base/schemas';
import { etapaDaRota, passaNoFiltro, FAIXAS_DA_ETAPA, faixaDoNegocio, impedimentoDaFaixa, lerContexto, paramsDoContexto, somarDias, vizinhasNoFunil, ordenarNaColuna, posicoesAoSoltar, reposicionar, tempoCurto, diaCurto, vendedoresDoFiltro, colunaNoQuadro } from './logic';

const primeiro = NEGOCIOS_EXEMPLO[0];
if (!primeiro) throw new Error('Exemplos vazios');
const base: Negocio = { ...primeiro, tipo: 'planejados', etapa: 'lead', status: 'novo', compromissos: [], situacao: 'aberto', aprovacao: undefined, contrato: undefined, retomarEm: undefined };
const comp = (status: Compromisso['status']): Compromisso => ({ id: 'c', tipo: 'visita', status, inicio: '2026-12-10T10:00', duracaoMin: 60, local: 'Loja', responsavel: 'X', observacao: '' });
const HOJE = '2026-12-04';

describe('contexto na URL', () => {
  it('lê funil, pessoa e visão, e volta ao padrão quando falta ou vem errado', () => {
    expect(lerContexto(new URLSearchParams('funil=soltos&pessoa=Gabriel&visao=tabela'), 'kanban')).toEqual({ funil: 'soltos', pessoas: ['Gabriel'], clientes: [], visao: 'tabela' });
    expect(lerContexto(new URLSearchParams('pessoa=Ana&pessoa=Bia&pessoa=Ana'), 'kanban').pessoas).toEqual(['Ana', 'Bia']);
    expect(lerContexto(new URLSearchParams('funil=xyz&visao=grade'), 'tabela')).toEqual({ funil: 'planejados', pessoas: [], clientes: [], visao: 'tabela' });
  });
  it('ida e volta: escrever e ler dá o mesmo contexto', () => {
    const c = { funil: 'todos', pessoas: ['Ana Flávia', 'Gabriel'], clientes: ['Lara Souza'], visao: 'kanban' } as const;
    expect(lerContexto(paramsDoContexto(c), 'tabela')).toEqual(c);
  });
  it('o funil padrão não entra no link', () => {
    expect(paramsDoContexto({ funil: 'planejados', pessoas: [], clientes: [], visao: 'kanban' }).toString()).toBe('visao=kanban');
  });
  it('busca: pessoa e cliente, cada grupo com "ou", os dois juntos com "e"', () => {
    expect(passaNoFiltro([], [], ['Ana', 'Bia'], 'Lara')).toBe(true);
    expect(passaNoFiltro(['Bia'], [], ['Ana', 'Bia'], 'Lara')).toBe(true);
    expect(passaNoFiltro([], ['Lara', 'Rui'], ['Ana'], 'Rui')).toBe(true);
    expect(passaNoFiltro([], ['Lara'], ['Ana'], 'Rui')).toBe(false);
    expect(passaNoFiltro(['Ana'], ['Lara'], ['Ana'], 'Rui')).toBe(false);
    expect(passaNoFiltro(['Ana'], ['Lara'], ['Ana'], 'Lara')).toBe(true);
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
    expect(vizinhasNoFunil(ETAPAS_PLANEJADOS, 'lead')).toEqual({ antes: 'nutricao', depois: 'visita' });
    expect(vizinhasNoFunil(ETAPAS_PLANEJADOS, 'nutricao')).toEqual({ antes: 'contrato', depois: 'lead' });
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

describe('ordem manual dos cards', () => {
  const c = (id: string, posicao?: number) => ({ id, posicao });
  it('põe os ordenados primeiro, pela posição, e mantém a ordem dos outros', () => {
    expect(ordenarNaColuna([c('a'), c('b', 20), c('c'), c('d', 10)]).map((x) => x.id)).toEqual(['d', 'b', 'a', 'c']);
  });
  it('em coluna vazia, o card ganha a primeira posição', () => {
    expect([...posicoesAoSoltar([], 'x', 0)]).toEqual([['x', 1024]]);
  });
  it('entre dois vizinhos com posição, só o card muda', () => {
    expect([...posicoesAoSoltar([c('a', 1024), c('b', 2048)], 'x', 1)]).toEqual([['x', 1536]]);
  });
  it('no topo, fica antes do primeiro; no fim, depois do último', () => {
    expect([...posicoesAoSoltar([c('a', 1024)], 'x', 0)]).toEqual([['x', 0]]);
    expect([...posicoesAoSoltar([c('a', 1024)], 'x', 1)]).toEqual([['x', 2048]]);
  });
  it('depois do último ordenado e antes dos sem posição, só o card muda', () => {
    expect([...posicoesAoSoltar([c('a', 1024), c('b')], 'x', 1)]).toEqual([['x', 2048]]);
  });
  it('entre cards sem posição, renumera a coluna toda com o card no lugar', () => {
    expect([...posicoesAoSoltar([c('a'), c('b')], 'x', 1)]).toEqual([['a', 1024], ['x', 2048], ['b', 3072]]);
  });
  it('sem espaço entre os vizinhos, renumera', () => {
    expect(posicoesAoSoltar([c('a', 1), c('b', 1 + 1e-9)], 'x', 1).size).toBe(3);
  });
});

describe('reposicionar', () => {
  const col = [{ id: 'a', posicao: 1024 }, { id: 'b', posicao: 2048 }, { id: 'c', posicao: 3072 }];
  it('não muda nada quando o card cai onde estava', () => {
    expect(reposicionar(col, 'b', 1).size).toBe(0);
  });
  it('sobe o card para o topo da própria coluna', () => {
    expect(reposicionar(col, 'c', 0)).toEqual(new Map([['c', 0]]));
  });
  it('card de outra coluna entra entre dois', () => {
    expect(reposicionar(col, 'x', 1)).toEqual(new Map([['x', 1536]]));
  });
});

describe('tempo curto do card', () => {
  const hoje = '2026-12-04';
  it('dias, meses e anos', () => {
    expect(tempoCurto('2026-12-04', hoje)).toBe('hoje');
    expect(tempoCurto('2026-12-13', hoje)).toBe('9d');
    expect(tempoCurto('2027-02-10', hoje)).toBe('2m');
    expect(tempoCurto('2028-01-04', hoje)).toBe('1a');
    expect(tempoCurto('2026-12-01', hoje)).toBe('há 3d');
  });
  it('dia do compromisso', () => {
    expect(diaCurto('2026-12-05T10:00', hoje)).toBe('amanhã');
    expect(diaCurto('2026-12-20T10:00', hoje)).toBe('20/12');
  });
});

describe('vendedoresDoFiltro', () => {
  it('junta a equipe ativa e quem aparece nos negócios, sem repetir', () => {
    const equipe = [{ tipo: 'vendedora' as const, nome: 'Fernanda', ativo: true }, { tipo: 'vendedora' as const, nome: 'Saiu', ativo: false }, { tipo: 'projetista' as const, nome: 'Gabriel', ativo: true }];
    expect(vendedoresDoFiltro([{ vendedora: 'Cristina' }, { vendedora: 'Fernanda' }, { vendedora: '' }], equipe)).toEqual(['Cristina', 'Fernanda']);
  });
});

describe('colunaNoQuadro', () => {
  it('contrato assinado (ganho) vai para Fechado', () => {
    expect(colunaNoQuadro({ etapa: 'contrato', situacao: 'ganho' })).toBe('fechado');
  });
  it('contrato emitido e ainda aberto fica na coluna Contrato', () => {
    expect(colunaNoQuadro({ etapa: 'contrato', situacao: 'aberto' })).toBe('etapa:contrato');
  });
});
