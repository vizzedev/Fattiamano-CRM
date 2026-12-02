/**
 * DMC:    FTT-30-00-10-300A
 * Título: Comercial › Base › Estado do protótipo (em memória)
 * BREX:   FTT-00-00-00-022A
 */
import { useSyncExternalStore } from 'react';
import { CLIENTES_EXEMPLO, NEGOCIOS_EXEMPLO } from './exemplos';
import type { Ambiente, Atividade, Cliente, Etapa, Negocio, Origem, TipoNegocio } from './schemas';

export interface EstadoComercial {
  readonly clientes: readonly Cliente[];
  readonly negocios: readonly Negocio[];
}

let estado: EstadoComercial = { clientes: CLIENTES_EXEMPLO, negocios: NEGOCIOS_EXEMPLO };
const ouvintes = new Set<() => void>();
let seq = 100;

function definir(novo: EstadoComercial): void {
  estado = novo;
  ouvintes.forEach((f) => f());
}

export function useComercial(): EstadoComercial {
  return useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => estado);
}

const hoje = (): string => new Date().toISOString().slice(0, 10);
const novaAtividade = (texto: string, autor: string, tipo: Atividade['tipo'] = 'sistema'): Atividade => ({ id: `at-${++seq}`, data: new Date().toISOString(), tipo, texto, autor });

export function alterarNegocio(id: string, mudar: (n: Negocio) => Negocio): void {
  definir({ ...estado, negocios: estado.negocios.map((n) => (n.id === id ? mudar(n) : n)) });
}

export function registrar(id: string, texto: string, autor: string, tipo: Atividade['tipo'] = 'sistema'): void {
  alterarNegocio(id, (n) => ({ ...n, ultimoContato: tipo === 'sistema' ? n.ultimoContato : hoje(), atividades: [novaAtividade(texto, autor, tipo), ...n.atividades] }));
}

export function moverEtapa(id: string, etapa: Etapa, autor: string, rotulo: string): void {
  alterarNegocio(id, (n) => ({ ...n, etapa, situacao: etapa === 'fechamento' ? 'ganho' : 'aberto', atividades: [novaAtividade(`Movido para ${rotulo}.`, autor), ...n.atividades] }));
}

export function marcarPerdido(id: string, motivo: string, autor: string): void {
  alterarNegocio(id, (n) => ({ ...n, situacao: 'perdido', motivoPerda: motivo, atividades: [novaAtividade(`Marcado como perdido: ${motivo}.`, autor), ...n.atividades] }));
}

export function trocarAmbientes(id: string, ambientes: readonly Ambiente[], autor: string): void {
  alterarNegocio(id, (n) => ({ ...n, ambientes, versaoProjeto: n.versaoProjeto + 1, aprovacao: undefined, atividades: [novaAtividade(`Projeto R${n.versaoProjeto + 1} importado do PROMOB, ${ambientes.length} ambientes.`, autor, 'projeto'), ...n.atividades] }));
}

export interface DadosNovoLead {
  readonly nome: string;
  readonly telefone: string;
  readonly origem: Origem;
  readonly arquiteto: string;
  readonly tipos: readonly TipoNegocio[];
  readonly vendedora: string;
}

export function criarLead(d: DadosNovoLead): string {
  const clienteId = `c${++seq}`;
  const cliente: Cliente = { id: clienteId, nome: d.nome, telefone: d.telefone, email: '', documento: '', endereco: '', origem: d.origem };
  const negocios: Negocio[] = d.tipos.map((tipo) => ({
    id: `n${++seq}`, clienteId, titulo: d.nome, tipo, etapa: 'contato', situacao: 'aberto', vendedora: d.vendedora, projetista: '',
    captacao: d.origem === 'arquiteto' && d.arquiteto !== '' ? d.arquiteto : d.vendedora, arquiteto: d.arquiteto, proximoContato: hoje(), ultimoContato: hoje(), versaoProjeto: 0, ambientes: [],
    descontoPct: 0, parcelasSaldo: 5, atividades: [novaAtividade('Lead cadastrado.', d.vendedora)],
  }));
  definir({ clientes: [cliente, ...estado.clientes], negocios: [...negocios, ...estado.negocios] });
  return clienteId;
}

export function ajustarProposta(id: string, mudanca: Partial<Pick<Negocio, 'descontoPct' | 'parcelasSaldo'>>): void {
  alterarNegocio(id, (n) => {
    const novoDesconto = mudanca.descontoPct ?? n.descontoPct;
    const aprovacao = n.aprovacao && novoDesconto > n.aprovacao.descontoPct ? undefined : n.aprovacao;
    return { ...n, ...mudanca, aprovacao };
  });
}

export function alternarAmbiente(id: string, ambienteId: string): void {
  alterarNegocio(id, (n) => ({ ...n, ambientes: n.ambientes.map((a) => (a.id === ambienteId ? { ...a, ativo: !a.ativo } : a)) }));
}

export function pedirAprovacao(id: string, autor: string): void {
  alterarNegocio(id, (n) => ({
    ...n,
    aprovacao: { descontoPct: n.descontoPct, situacao: 'pendente', pedidoPor: autor },
    atividades: [novaAtividade(`Pedido de aprovação de ${n.descontoPct.toLocaleString('pt-BR')}% de desconto.`, autor), ...n.atividades],
  }));
}

export function decidirAprovacao(id: string, aprovar: boolean, autor: string, motivo = ''): void {
  alterarNegocio(id, (n) => {
    if (!n.aprovacao) return n;
    const texto = aprovar ? `Desconto de ${n.aprovacao.descontoPct}% aprovado.` : `Desconto recusado: ${motivo}`;
    return { ...n, aprovacao: { ...n.aprovacao, situacao: aprovar ? 'aprovada' : 'recusada', decididoPor: autor, motivo }, atividades: [novaAtividade(texto, autor), ...n.atividades] };
  });
}
