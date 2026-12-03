/**
 * DMC:    FTT-30-00-10-310A
 * Título: Comercial › Base › Ações sobre negócios (funil, proposta, aprovação, contrato)
 * BREX:   FTT-00-00-00-022A
 */
import type { PlanoPagamento } from '../30-negociacao/pagamento';
import { entrarNaEtapa } from './acoes-agenda';
import { planoPadrao } from './exemplos';
import type { Ambiente, Atividade, Cliente, Negocio, Origem, TipoCaptacao, TipoNegocio } from './schemas';
import { alterarNegocio, auditar, auditarDepois, definir, hoje, lerEstado, nomeDoNegocio, novaAtividade, novoId } from './store';

export function registrar(id: string, texto: string, autor: string, tipo: Atividade['tipo'] = 'sistema'): void {
  alterarNegocio(id, (n) => ({ ...n, ultimoContato: tipo === 'sistema' ? n.ultimoContato : hoje(), atividades: [novaAtividade(texto, autor, tipo), ...n.atividades] }));
}

export function marcarPerdido(id: string, motivo: string, autor: string): void {
  alterarNegocio(id, (n) => ({ ...n, situacao: 'perdido', motivoPerda: motivo, atividades: [novaAtividade(`Marcado como perdido: ${motivo}.`, autor), ...n.atividades] }));
}

/** Troca os ambientes (importação do PROMOB) ou a lista de itens soltos lançados à mão. */
export function trocarAmbientes(id: string, ambientes: readonly Ambiente[], autor: string, origem: 'promob' | 'manual' = 'promob'): void {
  const texto = (versao: number) => (origem === 'promob'
    ? `Projeto R${versao} importado do PROMOB, ${ambientes.length} ambientes.`
    : `Itens atualizados: ${ambientes.length} ${ambientes.length === 1 ? 'item' : 'itens'}.`);
  alterarNegocio(id, (n) => ({ ...n, ambientes, versaoProjeto: n.versaoProjeto + 1, aprovacao: undefined, atividades: [novaAtividade(texto(n.versaoProjeto + 1), autor, 'projeto'), ...n.atividades] }));
  auditar(autor, 'Importação PROMOB', `${nomeDoNegocio(id)}: ${ambientes.length} ${origem === 'promob' ? 'ambientes' : 'itens lançados'}.`);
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
  const clienteId = novoId();
  const cliente: Cliente = { id: clienteId, tipoPessoa: 'pf', nome: d.nome, telefone: d.telefone, email: '', documento: '', endereco: '', enderecoObra: '', origem: d.origem };
  const negocios: Negocio[] = d.tipos.map((tipo) => ({
    id: novoId(), clienteId, titulo: d.nome, tipo, etapa: 'lead', etapaDesde: hoje(), status: 'novo', compromissos: [], situacao: 'aberto', vendedora: d.vendedora, projetista: '',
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
  const final = () => lerEstado().negocios.find((n) => n.id === id);
  if (mudanca.rtPct !== undefined) auditarDepois(`rt-${id}`, autor, 'RT alterada', () => `${nomeDoNegocio(id)}: RT ${(final()?.rtPct ?? 0).toLocaleString('pt-BR')}%.`);
  if (mudanca.descontoPct !== undefined) auditarDepois(`desconto-${id}`, autor, 'Desconto alterado', () => `${nomeDoNegocio(id)}: desconto ${(final()?.descontoPct ?? 0).toLocaleString('pt-BR')}%.`);
}

const ROTULO_PAGAMENTO: Readonly<Partial<Record<keyof PlanoPagamento, string>>> = {
  entradaValor: 'entrada', entradaVezes: 'divisão da entrada', dataPedidoFabrica: 'data do pedido à fábrica', contaEntradaId: 'conta da entrada',
  modalidade: 'modalidade do saldo', parcelasSaldo: 'parcelas do saldo', diaVencimento: 'dia do vencimento', contaSaldoId: 'conta das parcelas',
};

export function ajustarPagamento(id: string, mudanca: Partial<PlanoPagamento>, autor = ''): void {
  alterarNegocio(id, (n) => ({ ...n, pagamento: { ...n.pagamento, ...mudanca } }));
  const campos = Object.entries(ROTULO_PAGAMENTO).filter(([k]) => k in mudanca).map(([, r]) => r).join(', ');
  if (autor && campos) auditarDepois(`pagamento-${id}-${campos}`, autor, 'Pagamento alterado', () => `${nomeDoNegocio(id)}: ${campos}.`);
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
  auditar(autor, 'Pedido de aprovação', `${nomeDoNegocio(id)}: ${pct.toLocaleString('pt-BR')}% de desconto.`);
}

export function decidirAprovacao(id: string, aprovar: boolean, autor: string, motivo = ''): void {
  alterarNegocio(id, (n) => {
    if (!n.aprovacao) return n;
    const texto = aprovar ? `Desconto de ${n.aprovacao.descontoPct}% aprovado.` : `Desconto recusado: ${motivo}`;
    return { ...n, aprovacao: { ...n.aprovacao, situacao: aprovar ? 'aprovada' : 'recusada', decididoPor: autor, motivo }, atividades: [novaAtividade(texto, autor), ...n.atividades] };
  });
  auditar(autor, aprovar ? 'Desconto aprovado' : 'Desconto recusado', `${nomeDoNegocio(id)}${motivo ? `: ${motivo}` : ''}.`);
}

export function definirCaptacao(id: string, autor: string, mudanca: Pick<Negocio, 'captacaoTipo' | 'captacao' | 'arquiteto'>): void {
  alterarNegocio(id, (n) => ({ ...n, ...mudanca, atividades: [novaAtividade(`Captação: ${mudanca.captacao}.`, autor), ...n.atividades] }));
}

/** Emite o contrato com o próximo número; devolve o número. */
export function emitirContrato(id: string, autor: string): string {
  const { config } = lerEstado();
  const numero = `${String(config.proximoContrato).padStart(5, '0')}/${new Date().getFullYear()}`;
  definir((e) => ({ ...e, config: { ...e.config, proximoContrato: e.config.proximoContrato + 1 } }));
  alterarNegocio(id, (n0) => {
    const n = entrarNaEtapa(n0, 'contrato', autor);
    // Congela os parâmetros de cálculo junto com o pagamento (o banco trava o pagamento depois da emissão).
    return { ...n, pagamento: { ...n.pagamento, parametros: config.parametros }, contrato: { numero, emitidoEm: new Date().toISOString(), emitidoPor: autor }, atividades: [novaAtividade(`Contrato ${numero} emitido.`, autor), ...n.atividades] };
  });
  auditar(autor, 'Contrato emitido', `Contrato ${numero}, ${nomeDoNegocio(id)}.`);
  return numero;
}
