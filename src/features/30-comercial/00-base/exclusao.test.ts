/**
 * DMC:    FTT-30-00-00-720A
 * Título: Comercial › Base › Testes da exclusão (quem exclui, impedimentos e plano de gravação)
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { planoDeGravacao } from './banco/plano';
import { CLIENTES_EXEMPLO, CONFIGURACAO_EXEMPLO, NEGOCIOS_EXEMPLO, PROFISSIONAIS_EXEMPLO } from './exemplos';
import { checarExclusaoDeEspecificador, checarExclusaoDeNegocios, podeExcluir } from './logic';
import type { Negocio } from './schemas';
import type { EstadoComercial } from './store';

const primeiro = NEGOCIOS_EXEMPLO[0];
if (!primeiro) throw new Error('Exemplos vazios');
const n0: Negocio = { ...primeiro, contrato: undefined, aprovacao: undefined, captacaoTipo: 'arquiteto', captacao: 'Ana Arq', arquiteto: 'Ana Arq' };
const comContrato: Negocio = { ...n0, contrato: { numero: '00001/2026', emitidoEm: '', emitidoPor: 'T' } };
const estado = (parte: Partial<EstadoComercial>): EstadoComercial => ({
  clientes: CLIENTES_EXEMPLO, negocios: NEGOCIOS_EXEMPLO, profissionais: PROFISSIONAIS_EXEMPLO, config: CONFIGURACAO_EXEMPLO, auditoria: [], ...parte,
});
const nomes = (ops: ReturnType<typeof planoDeGravacao>): string[] => ops.map((o) => (o.tipo === 'funcao' ? o.nome : `${o.tipo}:${o.tabela}`));

describe('quem exclui', () => {
  it('só gerente comercial e diretoria', () => {
    expect(podeExcluir('diretoria')).toBe(true);
    expect(podeExcluir('gerente_comercial')).toBe(true);
    expect(podeExcluir('vendedor')).toBe(false);
    expect(podeExcluir('projetista')).toBe(false);
    expect(podeExcluir(undefined)).toBe(false);
  });
  it('negócio com contrato emitido só a diretoria', () => {
    expect(checarExclusaoDeNegocios([comContrato], 'gerente_comercial')).toMatch(/diretoria/);
    expect(checarExclusaoDeNegocios([comContrato], 'diretoria')).toBe('');
    expect(checarExclusaoDeNegocios([n0], 'gerente_comercial')).toBe('');
    expect(checarExclusaoDeNegocios([n0], 'vendedor')).not.toBe('');
  });
  it('arquiteto em uso não sai; livre sai; equipe e Diretoria nunca', () => {
    expect(checarExclusaoDeEspecificador({ tipo: 'arquiteto', nome: 'Ana Arq' }, [n0], 'diretoria')).toMatch(/1 negócio/);
    expect(checarExclusaoDeEspecificador({ tipo: 'arquiteto', nome: 'Outra' }, [n0], 'gerente_comercial')).toBe('');
    expect(checarExclusaoDeEspecificador({ tipo: 'vendedora', nome: 'Outra' }, [n0], 'diretoria')).not.toBe('');
    expect(checarExclusaoDeEspecificador({ tipo: 'indicador', nome: 'Diretoria' }, [], 'diretoria')).not.toBe('');
  });
});

describe('plano de gravação da exclusão', () => {
  it('negócio excluído vai por excluir_negocio', () => {
    const antes = estado({ negocios: [n0] });
    expect(planoDeGravacao(antes, estado({ negocios: [] }))).toEqual([{ tipo: 'funcao', nome: 'excluir_negocio', args: { p_negocio: n0.id } }]);
  });
  it('cliente excluído leva os negócios dele numa função só', () => {
    const antes = estado({ negocios: [n0] });
    const depois = estado({ negocios: [], clientes: CLIENTES_EXEMPLO.filter((c) => c.id !== n0.clienteId) });
    expect(nomes(planoDeGravacao(antes, depois))).toEqual(['excluir_cliente']);
  });
  it('profissional excluído vai por excluir_profissional', () => {
    const p = PROFISSIONAIS_EXEMPLO.find((x) => x.tipo === 'arquiteto');
    if (!p) throw new Error('sem arquiteto de exemplo');
    const depois = estado({ profissionais: PROFISSIONAIS_EXEMPLO.filter((x) => x.id !== p.id) });
    expect(planoDeGravacao(estado({}), depois)).toEqual([{ tipo: 'funcao', nome: 'excluir_profissional', args: { p_profissional: p.id } }]);
  });
});
