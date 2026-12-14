/**
 * DMC:    FTT-30-00-10-320A
 * Título: Comercial › Base › Ações de cadastro e configuração
 * BREX:   FTT-00-00-00-022A
 */
import { titulosComNovoNome } from './logic';
import type { Cliente, Configuracao, ContaBancaria, Profissional } from './schemas';
import { auditar, definir, lerEstado, novoId } from './store';

export function salvarCliente(cliente: Cliente, autor: string): void {
  definir((e) => {
    const antigo = e.clientes.find((c) => c.id === cliente.id)?.nome ?? cliente.nome;
    return { ...e, clientes: e.clientes.map((c) => (c.id === cliente.id ? cliente : c)), negocios: titulosComNovoNome(e.negocios, cliente.id, antigo, cliente.nome) };
  });
  auditar(autor, 'Cliente alterado', cliente.nome);
}

/** Cria (sem id) ou atualiza um profissional; devolve o id. */
export function salvarProfissional(p: Omit<Profissional, 'id'> & { readonly id?: string | undefined }, autor: string): string {
  const id = p.id ?? novoId();
  const completo: Profissional = { ...p, id };
  definir((e) => ({
    ...e,
    profissionais: e.profissionais.some((x) => x.id === id) ? e.profissionais.map((x) => (x.id === id ? completo : x)) : [...e.profissionais, completo],
  }));
  auditar(autor, p.id ? 'Profissional alterado' : 'Profissional cadastrado', p.nome);
  return id;
}

/** Exclui o cliente e todos os negócios dele (o banco apaga junto ambientes, histórico e agenda). */
export function excluirCliente(id: string, autor: string): void {
  const e = lerEstado();
  const nome = e.clientes.find((c) => c.id === id)?.nome ?? 'Cliente';
  const qtd = e.negocios.filter((n) => n.clienteId === id).length;
  definir((x) => ({ ...x, clientes: x.clientes.filter((c) => c.id !== id), negocios: x.negocios.filter((n) => n.clienteId !== id) }));
  auditar(autor, 'Cliente excluído', `${nome}, com ${qtd} negócio(s)`);
}

/** Exclui um arquiteto ou indicador que não está em nenhum negócio. */
export function excluirProfissional(id: string, autor: string): void {
  const p = lerEstado().profissionais.find((x) => x.id === id);
  if (!p) return;
  definir((x) => ({ ...x, profissionais: x.profissionais.filter((y) => y.id !== id) }));
  auditar(autor, 'Profissional excluído', `${p.nome} (${p.tipo})`);
}

export function salvarConfiguracao(config: Configuracao, autor: string): void {
  definir((e) => ({ ...e, config: { ...config, contas: e.config.contas } }));
  auditar(autor, 'Parâmetros alterados', 'Parâmetros, prazos ou contas da loja.');
}

export function adicionarConta(conta: Omit<ContaBancaria, 'id'>, autor: string): void {
  definir((e) => ({ ...e, config: { ...e.config, contas: [...e.config.contas, { ...conta, id: novoId() }] } }));
  auditar(autor, 'Conta bancária cadastrada', conta.apelido);
}

export function removerConta(id: string, autor: string): void {
  definir((e) => ({ ...e, config: { ...e.config, contas: e.config.contas.filter((c) => c.id !== id) } }));
  auditar(autor, 'Conta bancária removida', id);
}
