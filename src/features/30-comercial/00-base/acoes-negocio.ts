/**
 * DMC:    FTT-30-00-10-310A
 * Título: Comercial › Base › Ações sobre negócios (funil, proposta, aprovação, contrato)
 * BREX:   FTT-00-00-00-022A
 */
import type { PlanoPagamento } from '../30-negociacao/pagamento';
import { planoPadrao } from './exemplos';
import type { Ambiente, Atividade, Cliente, Etapa, Negocio, Origem, TipoCaptacao, TipoNegocio } from './schemas';
import { alterarNegocio, auditar, definir, hoje, lerEstado, novaAtividade, novoId } from './store';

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
  auditar(autor, 'Importação PROMOB', `${ambientes.length} ambientes no negócio ${id}.`);
}

export interface DadosNovoLead {
  readonly nome: string;
  readonly telefone: string;
  readonly origem: Origem;
  readonly arquiteto: string;
  readonly captacaoTipo: TipoCaptacao;
  readonly captacao: string;
  readonly tipos: readonly TipoNegocio[];
  readonly vendedora: string;
  readonly rtPct: number;
}

export function criarLead(d: DadosNovoLead): string {
  const clienteId = novoId('c');
  const cliente: Cliente = { id: clienteId, tipoPessoa: 'pf', nome: d.nome, telefone: d.telefone, email: '', documento: '', endereco: '', enderecoObra: '', origem: d.origem };
  const negocios: Negocio[] = d.tipos.map((tipo) => ({
    id: novoId('n'), clienteId, titulo: d.nome, tipo, etapa: 'contato', situacao: 'aberto', vendedora: d.vendedora, projetista: '',
    captacaoTipo: d.captacaoTipo, captacao: d.captacao, arquiteto: d.arquiteto, rtPct: d.rtPct, proximoContato: hoje(), ultimoContato: hoje(),
    versaoProjeto: 0, ambientes: [], descontoPct: 0, pagamento: { ...planoPadrao(), contaEntradaId: lerEstado().config.contaFabricaId },
    atividades: [novaAtividade('Lead cadastrado.', d.vendedora)],
  }));
  definir((e) => ({ ...e, clientes: [cliente, ...e.clientes], negocios: [...negocios, ...e.negocios] }));
  auditar(d.vendedora, 'Novo lead', `${d.nome} (${d.tipos.join(' e ')}).`);
  return clienteId;
}

export function ajustarProposta(id: string, autor: string, mudanca: Partial<Pick<Negocio, 'descontoPct' | 'rtPct'>>): void {
  alterarNegocio(id, (n) => {
    const novoDesconto = mudanca.descontoPct ?? n.descontoPct;
    const aprovacao = n.aprovacao && novoDesconto > n.aprovacao.descontoPct ? undefined : n.aprovacao;
    return { ...n, ...mudanca, aprovacao };
  });
  if (mudanca.rtPct !== undefined) auditar(autor, 'RT alterada', `Negócio ${id}: RT ${mudanca.rtPct}%.`);
}

export function ajustarPagamento(id: string, mudanca: Partial<PlanoPagamento>): void {
  alterarNegocio(id, (n) => ({ ...n, pagamento: { ...n.pagamento, ...mudanca } }));
}

export function alternarAmbiente(id: string, ambienteId: string): void {
  alterarNegocio(id, (n) => ({ ...n, ambientes: n.ambientes.map((a) => (a.id === ambienteId ? { ...a, ativo: !a.ativo } : a)) }));
}

export function pedirAprovacao(id: string, autor: string): void {
  const pct = lerEstado().negocios.find((n) => n.id === id)?.descontoPct ?? 0;
  alterarNegocio(id, (n) => ({
    ...n,
    aprovacao: { descontoPct: n.descontoPct, situacao: 'pendente', pedidoPor: autor },
    atividades: [novaAtividade(`Pedido de aprovação de ${n.descontoPct.toLocaleString('pt-BR')}% de desconto.`, autor), ...n.atividades],
  }));
  auditar(autor, 'Pedido de aprovação', `Negócio ${id}: ${pct}% de desconto.`);
}

export function decidirAprovacao(id: string, aprovar: boolean, autor: string, motivo = ''): void {
  alterarNegocio(id, (n) => {
    if (!n.aprovacao) return n;
    const texto = aprovar ? `Desconto de ${n.aprovacao.descontoPct}% aprovado.` : `Desconto recusado: ${motivo}`;
    return { ...n, aprovacao: { ...n.aprovacao, situacao: aprovar ? 'aprovada' : 'recusada', decididoPor: autor, motivo }, atividades: [novaAtividade(texto, autor), ...n.atividades] };
  });
  auditar(autor, aprovar ? 'Desconto aprovado' : 'Desconto recusado', `Negócio ${id}${motivo ? `: ${motivo}` : ''}.`);
}

export function definirCaptacao(id: string, autor: string, mudanca: Pick<Negocio, 'captacaoTipo' | 'captacao' | 'arquiteto'>): void {
  alterarNegocio(id, (n) => ({ ...n, ...mudanca, atividades: [novaAtividade(`Captação: ${mudanca.captacao}.`, autor), ...n.atividades] }));
}

/** Emite o contrato com o próximo número; devolve o número. */
export function emitirContrato(id: string, autor: string): string {
  const { config } = lerEstado();
  const numero = `${String(config.proximoContrato).padStart(5, '0')}/${new Date().getFullYear()}`;
  definir((e) => ({ ...e, config: { ...e.config, proximoContrato: e.config.proximoContrato + 1 } }));
  alterarNegocio(id, (n) => ({ ...n, contrato: { numero, emitidoEm: new Date().toISOString(), emitidoPor: autor }, atividades: [novaAtividade(`Contrato ${numero} emitido.`, autor), ...n.atividades] }));
  auditar(autor, 'Contrato emitido', `Contrato ${numero}, negócio ${id}.`);
  return numero;
}
