/**
 * DMC:    FTT-30-00-70-710A
 * Título: Comercial › Banco › Testes do plano de gravação e da conversão de linhas
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { CLIENTES_EXEMPLO, CONFIGURACAO_EXEMPLO, NEGOCIOS_EXEMPLO, PROFISSIONAIS_EXEMPLO, planoPadrao } from '../exemplos';
import type { Negocio } from '../schemas';
import type { EstadoComercial } from '../store';
import { compromissoDaLinha, equipeDe, ErroCadastro, linhaDoCompromisso, linhaDoNegocio, linhaNegocio, negocioDaLinha, parametrosDaLinha } from './linhas';
import { planoDeGravacao, type Operacao } from './plano';

const primeiro = NEGOCIOS_EXEMPLO[0];
if (!primeiro) throw new Error('Exemplos vazios');
const n0: Negocio = { ...primeiro, aprovacao: undefined, contrato: undefined, bloqueio: undefined, atividades: [], compromissos: [] };
const estado = (negocios: readonly Negocio[]): EstadoComercial => ({ clientes: CLIENTES_EXEMPLO, negocios, profissionais: PROFISSIONAIS_EXEMPLO, config: CONFIGURACAO_EXEMPLO, auditoria: [] });
const plano = (depois: Negocio): Operacao[] => planoDeGravacao(estado([n0]), estado([depois]));
const resumo = (ops: readonly Operacao[]): string[] => ops.map((o) => (o.tipo === 'funcao' ? `funcao:${o.nome}` : `${o.tipo}:${o.tabela}`));
const ativ = (texto: string, tipo: 'sistema' | 'contato' = 'sistema') => ({ id: texto, data: '2026-12-02T10:00:00Z', tipo, texto, autor: 'T' });

describe('plano de gravação', () => {
  it('nada mudou, nada grava', () => {
    expect(plano(n0)).toEqual([]);
  });
  it('mudar a etapa grava o negócio e o histórico', () => {
    expect(resumo(plano({ ...n0, etapa: 'ajustes', atividades: [ativ('Movido para Ajustes.')] }))).toEqual(['alterar:negocios', 'gravar:atividades']);
  });
  it('pedido de aprovação vai pela função do banco, sem repetir o histórico', () => {
    const d: Negocio = { ...n0, descontoPct: 10, aprovacao: { descontoPct: 10, situacao: 'pendente', pedidoPor: 'T' }, atividades: [ativ('Pedido de aprovação de 10%.')] };
    expect(resumo(plano(d))).toEqual(['alterar:negocios', 'funcao:pedir_aprovacao']);
  });
  it('decisão do desconto vai pela função do banco', () => {
    const a: Negocio = { ...n0, descontoPct: 10, aprovacao: { descontoPct: 10, situacao: 'pendente', pedidoPor: 'T' } };
    const d: Negocio = { ...a, aprovacao: { descontoPct: 10, situacao: 'recusada', pedidoPor: 'T', motivo: 'alto' } };
    const ops = planoDeGravacao(estado([a]), estado([d]));
    expect(ops).toEqual([{ tipo: 'funcao', nome: 'decidir_aprovacao', args: { p_negocio: n0.id, p_aprovar: false, p_motivo: 'alto' } }]);
  });
  it('contrato emitido chama emitir_contrato e não grava a etapa direto', () => {
    const d: Negocio = { ...n0, etapa: 'contrato', contrato: { numero: '00024/2026', emitidoEm: '', emitidoPor: 'T' } };
    expect(resumo(plano(d))).toEqual(['funcao:emitir_contrato']);
  });
});

describe('plano de gravação: PROMOB e versões', () => {
  it('nova versão do PROMOB chama importar_ambientes', () => {
    expect(resumo(plano({ ...n0, versaoProjeto: n0.versaoProjeto + 1 }))).toEqual(['funcao:importar_ambientes']);
  });
  it('reimportar na mesma versão (custo ou ambiente novo) também chama importar_ambientes', () => {
    const amb = { id: 'z1', ordem: 9, nome: 'Varanda', custoFabrica: 10, cor: '', puxador: '', ferragem: '', observacao: '', ativo: true };
    expect(resumo(plano({ ...n0, ambientes: [...n0.ambientes, amb] }))).toEqual(['funcao:importar_ambientes']);
  });
  it('revisar o texto do ambiente grava o ambiente direto', () => {
    const [a0, ...resto] = n0.ambientes;
    if (!a0) throw new Error('sem ambiente');
    const ops = plano({ ...n0, ambientes: [{ ...a0, cor: 'MDP Freijó.' }, ...resto] });
    expect(ops).toEqual([{ tipo: 'alterar', tabela: 'ambientes', id: a0.id, campos: { ordem: a0.ordem, ativo: a0.ativo, nome: a0.nome, cor: 'MDP Freijó.', puxador: a0.puxador, ferragem: a0.ferragem, observacao: a0.observacao } }]);
  });
  it('mudar a ordem grava só a ordem dos ambientes, sem reimportar', () => {
    const [a0, a1, ...resto] = n0.ambientes;
    if (!a0 || !a1) throw new Error('sem ambientes');
    const ops = plano({ ...n0, ambientes: [{ ...a1, ordem: a0.ordem }, { ...a0, ordem: a1.ordem }, ...resto] });
    expect(ops.map((o) => (o.tipo === 'alterar' ? `${o.tabela}:${o.id}:${String(o.campos['ordem'])}` : o.tipo))).toEqual([`ambientes:${a1.id}:${a0.ordem}`, `ambientes:${a0.id}:${a1.ordem}`]);
  });
  it('apresentar a versão chama apresentar_versao com o valor', () => {
    const v = { versao: n0.versaoProjeto, situacao: 'apresentada' as const, em: '', por: 'T', total: 1234.5, descontoPct: 0, ambientes: [] };
    expect(plano({ ...n0, versoes: [v], atividades: [ativ('Orçamento apresentado.')] })).toEqual([{ tipo: 'funcao', nome: 'apresentar_versao', args: { p_negocio: n0.id, p_total: 1234.5 } }]);
  });
  it('agendamento grava o compromisso; o histórico dele o banco escreve', () => {
    const comp = { id: 'c1', tipo: 'visita' as const, status: 'agendado' as const, inicio: '2026-12-10T15:00', duracaoMin: 60, local: 'Loja', responsavel: 'Cristina', observacao: '' };
    const d: Negocio = { ...n0, compromissos: [comp], atividades: [ativ('Visita agendada para 10/12.', 'contato'), ativ('Movido para Visita à loja.')] };
    const ops = plano(d);
    expect(resumo(ops)).toEqual(['gravar:compromissos', 'gravar:atividades']);
    const atv = ops.at(-1);
    expect(atv?.tipo === 'gravar' ? atv.linhas.map((l) => l['texto']) : []).toEqual(['Movido para Visita à loja.']);
  });
  it('negócio novo grava cliente, negócio e histórico, nessa ordem', () => {
    const cliente = { id: 'novo-c', tipoPessoa: 'pf' as const, nome: 'Fulano', telefone: '67999990000', email: '', documento: '', endereco: '', enderecoObra: '', origem: 'loja' as const };
    const neg: Negocio = { ...n0, id: 'novo-n', clienteId: 'novo-c', atividades: [ativ('Lead cadastrado.')] };
    const ops = planoDeGravacao(estado([]), { ...estado([neg]), clientes: [cliente, ...CLIENTES_EXEMPLO] });
    expect(resumo(ops)).toEqual(['gravar:clientes', 'gravar:negocios', 'gravar:atividades']);
  });
  it('vendedora fora do cadastro dá erro claro', () => {
    expect(() => plano({ ...n0, vendedora: 'Ninguém' })).toThrow(ErroCadastro);
  });
  it('auditoria do banco não é gravada de novo', () => {
    const a = estado([n0]);
    const d = { ...a, auditoria: [{ id: 'x', data: '', usuario: 'T', acao: 'Contrato emitido', detalhe: '' }, { id: 'y', data: '', usuario: 'T', acao: 'Novo lead', detalhe: 'F' }] };
    expect(planoDeGravacao(a, d)).toEqual([{ tipo: 'gravar', tabela: 'auditoria', linhas: [{ acao: 'Novo lead', detalhe: 'F' }] }]);
  });
});

describe('conversão de linhas', () => {
  it('negócio vai e volta igual (colunas gravadas diretamente)', () => {
    const equipe = equipeDe(PROFISSIONAIS_EXEMPLO);
    const linha = linhaNegocio.parse({
      ...linhaDoNegocio(n0, equipe), etapa_desde: `${n0.etapaDesde}T10:00:00+00:00`, versao_projeto: n0.versaoProjeto, aprovacao_desconto_pct: null,
      aprovacao_situacao: null, aprovacao_pedido_por: null, aprovacao_decidido_por: null, aprovacao_motivo: null, contrato_numero: null,
      contrato_emitido_em: null, contrato_emitido_por: null,
    });
    const volta = negocioDaLinha(linha, { ambientes: n0.ambientes, atividades: [], compromissos: [] }, equipe, planoPadrao());
    expect(linhaDoNegocio(volta, equipe)).toEqual(linhaDoNegocio(n0, equipe));
  });
  it('compromisso troca o T pelo formato do banco e volta', () => {
    const c = { id: 'c', tipo: 'briefing' as const, status: 'agendado' as const, inicio: '2026-12-10T15:00', duracaoMin: 90, local: 'Obra', responsavel: 'Gabriel', observacao: '' };
    const linha = linhaDoCompromisso('n', c);
    expect(linha['inicio']).toBe('2026-12-10T15:00:00');
    expect(compromissoDaLinha({ id: 'c', negocio_id: 'n', tipo: 'briefing', status: 'agendado', inicio: '2026-12-10 15:00:00', duracao_min: 90, local: 'Obra', responsavel: 'Gabriel', observacao: '' })).toEqual(c);
  });
  it('parâmetros antigos do banco caem no padrão; chaves estranhas são ignoradas', () => {
    const p = parametrosDaLinha({ markup: 3, taxaCartaoPct: 1.5, alcadaGerentePct: 15 });
    expect([p.markup, p.volumeCartaoMensal, Object.keys(p).includes('alcadaGerentePct')]).toEqual([3, 80000, false]);
  });
});
