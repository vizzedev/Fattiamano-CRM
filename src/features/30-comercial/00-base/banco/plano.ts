/**
 * DMC:    FTT-30-00-70-210A
 * Título: Comercial › Banco › Plano de gravação: o que mudou na tela vira operações no banco
 * BREX:   FTT-00-00-00-022A
 *
 * Compara o estado antes e depois de uma ação e devolve as operações, em ordem.
 * Aprovação, importação do PROMOB e contrato vão pelas funções do banco, que já registram
 * o histórico e a auditoria; por isso esses registros locais não são gravados de novo.
 */
import { PREFIXO_EXCECAO } from '../acoes-excecao';
import type { Negocio } from '../schemas';
import type { EstadoComercial } from '../store';
import { equipeDe, linhaDoCliente, linhaDoCompromisso, linhaDoNegocio, linhaDoProfissional, type Equipe } from './linhas';

export type Operacao =
  | { readonly tipo: 'gravar'; readonly tabela: string; readonly linhas: readonly Record<string, unknown>[] }
  | { readonly tipo: 'alterar'; readonly tabela: string; readonly id: string | number; readonly campos: Record<string, unknown> }
  | { readonly tipo: 'funcao'; readonly nome: string; readonly args: Record<string, unknown> };

/** Ações cujo histórico e auditoria o próprio banco escreve. */
const AUDITORIA_DO_BANCO: ReadonlySet<string> = new Set(['Pedido de aprovação', 'Desconto aprovado', 'Desconto recusado', 'Importação PROMOB', 'Contrato emitido', 'Modelo do briefing', 'Versão apresentada', 'Catálogo de cores',
  'Pedido de exceção no pagamento', 'Exceção no pagamento aprovada', 'Exceção no pagamento recusada', 'Cliente excluído', 'Negócio excluído', 'Profissional excluído']);
const ROTULOS_DE_COMPROMISSO = ['Visita', 'Briefing', 'Apresentação'];

const igual = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const novos = <T extends { readonly id: string }>(antes: readonly T[], depois: readonly T[]): T[] => depois.filter((d) => !antes.some((a) => a.id === d.id));
const mudados = <T extends { readonly id: string }>(antes: readonly T[], depois: readonly T[]): T[] =>
  depois.filter((d) => { const a = antes.find((x) => x.id === d.id); return a !== undefined && !igual(a, d); });

function operacoesDeCadastro(antes: EstadoComercial, depois: EstadoComercial): Operacao[] {
  const ops: Operacao[] = [];
  const profs = [...novos(antes.profissionais, depois.profissionais), ...mudados(antes.profissionais, depois.profissionais)];
  if (profs.length > 0) ops.push({ tipo: 'gravar', tabela: 'profissionais', linhas: profs.map(linhaDoProfissional) });
  const clientes = [...novos(antes.clientes, depois.clientes), ...mudados(antes.clientes, depois.clientes)];
  if (clientes.length > 0) ops.push({ tipo: 'gravar', tabela: 'clientes', linhas: clientes.map(linhaDoCliente) });
  return ops;
}

/** Parâmetros numéricos e a chave de visualização do vendedor, que mora no mesmo jsonb. */
function comVisibilidade(c: EstadoComercial['config']): Record<string, unknown> {
  return { ...c.parametros, vendedorVeTodoFunil: c.vendedorVeTodoFunil !== false };
}

function operacoesDeConfiguracao(antes: EstadoComercial, depois: EstadoComercial): Operacao[] {
  const a = antes.config;
  const d = depois.config;
  const ops: Operacao[] = [];
  const contasNovas = novos(a.contas, d.contas);
  if (contasNovas.length > 0) ops.push({ tipo: 'gravar', tabela: 'contas_bancarias', linhas: contasNovas.map((c) => ({ ...c })) });
  a.contas.filter((c) => !d.contas.some((x) => x.id === c.id)).forEach((c) => ops.push({ tipo: 'alterar', tabela: 'contas_bancarias', id: c.id, campos: { ativo: false } }));
  const campos = { empresa: d.empresa, parametros: comVisibilidade(d), prazos: d.prazos, responsaveis: d.responsaveis, conta_fabrica_id: d.contaFabricaId || null };
  const antigos = { empresa: a.empresa, parametros: comVisibilidade(a), prazos: a.prazos, responsaveis: a.responsaveis, conta_fabrica_id: a.contaFabricaId || null };
  if (!igual(campos, antigos)) ops.push({ tipo: 'alterar', tabela: 'configuracao', id: 1, campos });
  // O modelo do briefing é da gestão de projetos, que não altera a configuração: vai pela função do banco.
  if (!igual(a.modeloBriefing, d.modeloBriefing)) ops.push({ tipo: 'funcao', nome: 'salvar_modelo_briefing', args: { p_modelo: d.modeloBriefing ?? null } });
  if (!igual(a.cores, d.cores)) ops.push({ tipo: 'funcao', nome: 'salvar_cores', args: { p_cores: d.cores ?? null } });
  return ops;
}

/** Importação: entrou, saiu ou mudou o custo de algum ambiente (texto, ordem e "ativo" vão pela gravação direta). */
const projetoDe = (n: Negocio): string => n.ambientes.map((x) => `${x.id}:${x.custoFabrica}`).sort().join('|');

/** Mudança de aprovação, PROMOB, versão apresentada ou contrato: a função do banco correspondente, ou nada. */
function funcaoDoBanco(a: Negocio, d: Negocio): Operacao | null {
  if (!a.contrato && d.contrato) {
    // Termo aditivo: a função recebe o negócio do contrato principal (migração 16); contrato novo segue como antes.
    return { tipo: 'funcao', nome: 'emitir_contrato', args: d.contrato.principalId ? { p_negocio: d.id, p_principal: d.contrato.principalId } : { p_negocio: d.id } };
  }
  const nova = d.versoes?.at(-1);
  if (nova && !igual(a.versoes, d.versoes)) return { tipo: 'funcao', nome: 'apresentar_versao', args: { p_negocio: d.id, p_total: nova.total } };
  if (d.versaoProjeto > a.versaoProjeto || projetoDe(a) !== projetoDe(d)) {
    const ambientes = d.ambientes.map((x) => ({ ordem: x.ordem, nome: x.nome, custoFabrica: x.custoFabrica, cor: x.cor, puxador: x.puxador, ferragem: x.ferragem, observacao: x.observacao, ativo: x.ativo }));
    return { tipo: 'funcao', nome: 'importar_ambientes', args: { p_negocio: d.id, p_ambientes: ambientes } };
  }
  return funcaoDeAprovacao(a.aprovacao, d);
}

function funcaoDeAprovacao(antes: Negocio['aprovacao'], d: Negocio): Operacao | null {
  const depois = d.aprovacao;
  if (!depois) return null;
  if (depois.situacao === 'pendente' && (antes?.situacao !== 'pendente' || antes.descontoPct !== depois.descontoPct)) return { tipo: 'funcao', nome: 'pedir_aprovacao', args: { p_negocio: d.id } };
  if (antes?.situacao === 'pendente' && depois.situacao !== 'pendente') {
    return { tipo: 'funcao', nome: 'decidir_aprovacao', args: { p_negocio: d.id, p_aprovar: depois.situacao === 'aprovada', p_motivo: depois.motivo ?? '' } };
  }
  return null;
}

/** Pagamento fora do padrão: o pedido e a decisão vão pelas funções do banco (o app não grava o campo). */
function funcaoDeExcecao(a: Negocio, d: Negocio): Operacao | null {
  const antes = a.pagamento.excecao;
  const depois = d.pagamento.excecao;
  if (!depois || igual(antes, depois)) return null;
  if (depois.situacao === 'pendente') return { tipo: 'funcao', nome: 'pedir_excecao_pagamento', args: { p_negocio: d.id } };
  if (antes?.situacao === 'pendente') {
    return { tipo: 'funcao', nome: 'decidir_excecao_pagamento', args: { p_negocio: d.id, p_aprovar: depois.situacao === 'aprovada', p_motivo: depois.motivo ?? '' } };
  }
  return null;
}

/** Histórico novo que o app grava; o que o banco já escreve sozinho fica de fora. */
function atividadesParaGravar(a: Negocio, d: Negocio, funcao: Operacao | null): Record<string, unknown>[] {
  if (funcao) return [];
  const agendaMudou = !igual(a.compromissos.map((c) => [c.id, c.status, c.inicio]), d.compromissos.map((c) => [c.id, c.status, c.inicio]));
  return novos(a.atividades, d.atividades)
    .filter((x) => !x.texto.startsWith(PREFIXO_EXCECAO))
    .filter((x) => !(agendaMudou && ROTULOS_DE_COMPROMISSO.some((r) => x.texto.startsWith(r))))
    .map((x) => ({ id: x.id, negocio_id: d.id, data: x.data, tipo: x.tipo, texto: x.texto }));
}

function operacoesDoNegocio(a: Negocio, d: Negocio, equipe: Equipe): Operacao[] {
  const ops: Operacao[] = [];
  const linhaA = linhaDoNegocio(a, equipe);
  const funcao = funcaoDoBanco(a, d);
  // A emissão do contrato leva o card para Contrato no banco: a etapa não vai pela gravação direta,
  // mas o resto (pagamento com os parâmetros congelados) é gravado antes da função travar o pagamento.
  const emissao = funcao?.tipo === 'funcao' && funcao.nome === 'emitir_contrato';
  const linhaD = emissao ? { ...linhaDoNegocio(d, equipe), etapa: linhaA['etapa'], status: linhaA['status'] } : linhaDoNegocio(d, equipe);
  if (!igual(linhaA, linhaD)) ops.push({ tipo: 'alterar', tabela: 'negocios', id: d.id, campos: linhaD });
  const comp = [...novos(a.compromissos, d.compromissos), ...mudados(a.compromissos, d.compromissos)];
  if (comp.length > 0) ops.push({ tipo: 'gravar', tabela: 'compromissos', linhas: comp.map((c) => linhaDoCompromisso(d.id, c)) });
  if (!funcao) {
    mudados(a.ambientes, d.ambientes).forEach((x) => ops.push({
      tipo: 'alterar', tabela: 'ambientes', id: x.id, campos: { ordem: x.ordem, ativo: x.ativo, nome: x.nome, cor: x.cor, puxador: x.puxador, ferragem: x.ferragem, observacao: x.observacao },
    }));
  }
  if (funcao) ops.push(funcao);
  const excecao = funcaoDeExcecao(a, d);
  if (excecao) ops.push(excecao);
  const atividades = atividadesParaGravar(a, d, funcao);
  if (atividades.length > 0) ops.push({ tipo: 'gravar', tabela: 'atividades', linhas: atividades });
  return ops;
}

function operacoesDeNegocioNovo(d: Negocio, equipe: Equipe): Operacao[] {
  const ops: Operacao[] = [{ tipo: 'gravar', tabela: 'negocios', linhas: [linhaDoNegocio(d, equipe)] }];
  if (d.compromissos.length > 0) ops.push({ tipo: 'gravar', tabela: 'compromissos', linhas: d.compromissos.map((c) => linhaDoCompromisso(d.id, c)) });
  if (d.atividades.length > 0) ops.push({ tipo: 'gravar', tabela: 'atividades', linhas: d.atividades.map((x) => ({ id: x.id, negocio_id: d.id, data: x.data, tipo: x.tipo, texto: x.texto })) });
  return ops;
}

const saiu = <T extends { readonly id: string }>(antes: readonly T[], depois: readonly T[]): T[] => antes.filter((a) => !depois.some((d) => d.id === a.id));

/**
 * Exclusões vão pelas funções do banco, que conferem o papel e apagam junto o que depende.
 * Cliente excluído leva os negócios dele: esses não pedem exclusão à parte.
 */
function operacoesDeExclusao(antes: EstadoComercial, depois: EstadoComercial): Operacao[] {
  const clientes = saiu(antes.clientes, depois.clientes);
  const doCliente = new Set(clientes.map((c) => c.id));
  return [
    ...saiu(antes.negocios, depois.negocios).filter((n) => !doCliente.has(n.clienteId)).map((n): Operacao => ({ tipo: 'funcao', nome: 'excluir_negocio', args: { p_negocio: n.id } })),
    ...clientes.map((c): Operacao => ({ tipo: 'funcao', nome: 'excluir_cliente', args: { p_cliente: c.id } })),
    ...saiu(antes.profissionais, depois.profissionais).map((p): Operacao => ({ tipo: 'funcao', nome: 'excluir_profissional', args: { p_profissional: p.id } })),
  ];
}

/** Operações, na ordem em que precisam ir ao banco. Lança ErroCadastro se faltar alguém da equipe. */
export function planoDeGravacao(antes: EstadoComercial, depois: EstadoComercial): Operacao[] {
  const equipe = equipeDe(depois.profissionais);
  const ops: Operacao[] = [...operacoesDeCadastro(antes, depois), ...operacoesDeConfiguracao(antes, depois)];
  for (const d of depois.negocios) {
    const a = antes.negocios.find((x) => x.id === d.id);
    if (!a) ops.push(...operacoesDeNegocioNovo(d, equipe));
    else if (a !== d) ops.push(...operacoesDoNegocio(a, d, equipe));
  }
  ops.push(...operacoesDeExclusao(antes, depois));
  const auditoria = novos(antes.auditoria, depois.auditoria).filter((r) => !AUDITORIA_DO_BANCO.has(r.acao)).reverse();
  if (auditoria.length > 0) ops.push({ tipo: 'gravar', tabela: 'auditoria', linhas: auditoria.map((r) => ({ acao: r.acao.slice(0, 80), detalhe: r.detalhe.slice(0, 1000) })) });
  return ops;
}
