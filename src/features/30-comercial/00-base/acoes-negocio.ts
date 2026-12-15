/**
 * DMC:    FTT-30-00-10-310A
 * Título: Comercial › Base › Ações sobre negócios (funil, proposta, aprovação, contrato)
 * BREX:   FTT-00-00-00-022A
 */
import type { PlanoPagamento } from '../30-negociacao/pagamento';
import { brl } from '@/lib/formato';
import { apresentar, versaoDepoisDeImportar } from '../90-promob/versoes';
import { reposicionarAmbiente } from '../90-promob/importar';
import { entrarNaEtapa } from './acoes-agenda';
import { numeroDoAditivo, podeVoltarAoFunilEm, rotuloVersao } from './logic';
import { planoPadrao } from './exemplos';
import { ROTULO_ETAPA, type Ambiente, type Atividade, type Cliente, type Etapa, type Negocio, type Origem, type TipoCaptacao, type TipoNegocio } from './schemas';
import { alterarNegocio, auditar, auditarDepois, definir, hoje, lerEstado, nomeDoNegocio, novaAtividade, novoId } from './store';

/** Ordem manual dos cards: grava a posição nova de cada card (sem histórico: é só arrumação da coluna). */
export function posicionarCards(posicoes: ReadonlyMap<string, number>): void {
  if (posicoes.size === 0) return;
  definir((e) => ({ ...e, negocios: e.negocios.map((n) => { const p = posicoes.get(n.id); return p === undefined || p === n.posicao ? n : { ...n, posicao: p }; }) }));
}

/** Exclui o negócio (o banco apaga junto ambientes, histórico e agenda); o cliente continua cadastrado. */
export function excluirNegocio(id: string, autor: string): void {
  const nome = nomeDoNegocio(id);
  definir((e) => ({ ...e, negocios: e.negocios.filter((n) => n.id !== id) }));
  auditar(autor, 'Negócio excluído', nome);
}

export function registrar(id: string, texto: string, autor: string, tipo: Atividade['tipo'] = 'sistema'): void {
  alterarNegocio(id, (n) => ({ ...n, ultimoContato: tipo === 'sistema' ? n.ultimoContato : hoje(), atividades: [novaAtividade(texto, autor, tipo), ...n.atividades] }));
}

export interface RegistroManual {
  readonly texto: string;
  readonly tipo: Atividade['tipo'];
  /** Dia em que o contato aconteceu (AAAA-MM-DD); pode ser anterior a hoje. */
  readonly dia: string;
  /** Próximo contato combinado; vazio mantém o atual. */
  readonly proximoContato: string;
}

/** Registro feito à mão no histórico, com o dia do contato e o próximo contato. */
export function registrarContato(id: string, r: RegistroManual, autor: string): void {
  const quando = r.dia === hoje() ? new Date().toISOString() : `${r.dia}T15:00:00.000Z`;
  alterarNegocio(id, (n) => {
    const atividades = [{ ...novaAtividade(r.texto, autor, r.tipo), data: quando }, ...n.atividades].sort((x, y) => y.data.localeCompare(x.data));
    const ultimoContato = r.dia > n.ultimoContato ? r.dia : n.ultimoContato;
    return { ...n, atividades, ultimoContato, proximoContato: r.proximoContato || n.proximoContato };
  });
}

export function marcarPerdido(id: string, motivo: string, autor: string): void {
  alterarNegocio(id, (n) => ({ ...n, situacao: 'perdido', motivoPerda: motivo, atividades: [novaAtividade(`Marcado como perdido: ${motivo}.`, autor), ...n.atividades] }));
}

/** Troca os ambientes (importação do PROMOB) ou a lista de itens soltos lançados à mão. */
export function trocarAmbientes(id: string, ambientes: readonly Ambiente[], autor: string, origem: 'promob' | 'manual' = 'promob'): void {
  const texto = (versao: number) => (origem === 'promob'
    ? `Projeto R${versao - 1} importado do PROMOB, ${ambientes.length} ambientes.`
    : `Itens atualizados: ${ambientes.length} ${ambientes.length === 1 ? 'item' : 'itens'}.`);
  alterarNegocio(id, (n) => {
    const versao = versaoDepoisDeImportar(n);
    return { ...n, ambientes, versaoProjeto: versao, aprovacao: undefined, atividades: [novaAtividade(texto(versao), autor, 'projeto'), ...n.atividades] };
  });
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
  /** Cadastro completo, quando já preenchido no lead (CPF/CNPJ, e-mail, endereços). */
  readonly cadastro?: Partial<Omit<Cliente, 'id' | 'nome' | 'telefone' | 'origem'>> | undefined;
  /** Observação livre (ex.: quem indicou); vira a primeira anotação do histórico. */
  readonly observacao?: string | undefined;
}

export const MAX_OBSERVACAO_LEAD = 500;

export function criarLead(d: DadosNovoLead): string {
  const clienteId = novoId();
  const cliente: Cliente = { id: clienteId, tipoPessoa: 'pf', email: '', documento: '', endereco: '', enderecoObra: '', ...d.cadastro, nome: d.nome, telefone: d.telefone, origem: d.origem };
  const observacao = (d.observacao ?? '').trim().slice(0, MAX_OBSERVACAO_LEAD);
  // Um instante depois de "Lead cadastrado", para aparecer logo acima dele no histórico.
  const anotacoes = observacao ? [{ ...novaAtividade(`Observação do cadastro: ${observacao}`, d.vendedora, 'contato'), data: new Date(Date.now() + 1).toISOString() }] : [];
  const negocios: Negocio[] = d.tipos.map((tipo) => ({
    id: novoId(), clienteId, titulo: d.nome, tipo, etapa: 'lead', etapaDesde: hoje(), status: 'novo', compromissos: [], situacao: 'aberto', vendedora: d.vendedora, projetista: '',
    captacaoTipo: d.captacaoTipo, captacao: d.captacao, arquiteto: d.arquiteto, rtPct: d.rtPct, proximoContato: hoje(), ultimoContato: hoje(),
    versaoProjeto: 0, ambientes: [], descontoPct: 0, pagamento: { ...planoPadrao(), contaEntradaId: lerEstado().config.contaFabricaId, contaSaldoId: '' },
    atividades: [...anotacoes, novaAtividade('Lead cadastrado.', d.vendedora)],
  }));
  definir((e) => ({ ...e, clientes: [cliente, ...e.clientes], negocios: [...negocios, ...e.negocios] }));
  auditar(d.vendedora, 'Novo lead', `${d.nome} (${d.tipos.join(' e ')}).`);
  return clienteId;
}

export interface DadosVoltaAoFunil {
  readonly clienteId: string;
  readonly tipo: TipoNegocio;
  readonly etapa: Etapa;
  readonly vendedora: string;
  readonly autor: string;
}

type Captacao = Pick<Negocio, 'captacaoTipo' | 'captacao' | 'arquiteto' | 'rtPct'>;

/** Quem trouxe, arquiteto e RT do último negócio do cliente (de preferência do mesmo tipo). */
function captacaoAnterior(negocios: readonly Negocio[], d: DadosVoltaAoFunil, rtPadrao: number): Captacao {
  const a = negocios.find((n) => n.clienteId === d.clienteId && n.tipo === d.tipo) ?? negocios.find((n) => n.clienteId === d.clienteId);
  if (!a) return { captacaoTipo: 'vendedora', captacao: d.vendedora, arquiteto: '', rtPct: rtPadrao };
  return { captacaoTipo: a.captacaoTipo, captacao: a.captacao, arquiteto: a.arquiteto, rtPct: a.rtPct };
}

/**
 * Coloca um cliente já cadastrado de novo no funil: abre um negócio novo, já na etapa escolhida.
 * Quem trouxe, arquiteto e RT vêm do último negócio do cliente (a captação continua a mesma).
 */
export function colocarNoFunil(d: DadosVoltaAoFunil): string | null {
  const estado = lerEstado();
  const cliente = estado.clientes.find((c) => c.id === d.clienteId);
  if (!cliente || !podeVoltarAoFunilEm(d.tipo, d.etapa)) return null;
  const base: Negocio = {
    id: novoId(), clienteId: cliente.id, titulo: cliente.nome, tipo: d.tipo, etapa: 'lead', etapaDesde: hoje(), status: 'novo', compromissos: [], situacao: 'aberto',
    vendedora: d.vendedora, projetista: '', ...captacaoAnterior(estado.negocios, d, estado.config.parametros.comissaoArquitetoPct), proximoContato: hoje(), ultimoContato: hoje(),
    versaoProjeto: 0, ambientes: [], descontoPct: 0, pagamento: { ...planoPadrao(), contaEntradaId: estado.config.contaFabricaId, contaSaldoId: '' },
    atividades: [novaAtividade('Cliente colocado de novo no funil pelo cadastro.', d.autor)],
  };
  const negocio = d.etapa === 'lead' ? base : entrarNaEtapa(base, d.etapa, d.autor);
  definir((e) => ({ ...e, negocios: [negocio, ...e.negocios] }));
  auditar(d.autor, 'Cliente de volta ao funil', `${cliente.nome} (${d.tipo === 'planejados' ? 'planejados' : 'móveis soltos'}), na etapa ${ROTULO_ETAPA[d.etapa]}.`);
  return negocio.id;
}

export interface MudancaProposta extends Partial<Pick<Negocio, 'descontoPct' | 'rtPct'>> {
  /** Com descontoPct: o desconto em R$ exatos que a pessoa digitou; sem ele, vale só o %. */
  readonly descontoValor?: number | undefined;
}

/** Plano de pagamento com o desconto em R$ trocado (ou tirado, quando o desconto veio pelo %). */
function comDescontoValor(p: PlanoPagamento, valor: number | undefined): PlanoPagamento {
  const { descontoValor: antigo, ...resto } = p;
  if (valor === antigo) return p;
  return valor === undefined ? resto : { ...resto, descontoValor: valor };
}

export function ajustarProposta(id: string, autor: string, mudanca: MudancaProposta): void {
  const { descontoValor, ...campos } = mudanca;
  alterarNegocio(id, (n) => {
    const novoDesconto = campos.descontoPct ?? n.descontoPct;
    const aprovacao = n.aprovacao && novoDesconto > n.aprovacao.descontoPct ? undefined : n.aprovacao;
    const pagamento = campos.descontoPct === undefined ? n.pagamento : comDescontoValor(n.pagamento, descontoValor);
    return { ...n, ...campos, pagamento, aprovacao };
  });
  const final = () => lerEstado().negocios.find((n) => n.id === id);
  if (mudanca.rtPct !== undefined) auditarDepois(`rt-${id}`, autor, 'RT alterada', () => `${nomeDoNegocio(id)}: RT ${(final()?.rtPct ?? 0).toLocaleString('pt-BR')}%.`);
  if (mudanca.descontoPct !== undefined) auditarDepois(`desconto-${id}`, autor, 'Desconto alterado', () => `${nomeDoNegocio(id)}: desconto ${(final()?.descontoPct ?? 0).toLocaleString('pt-BR')}%.`);
}

const ROTULO_PAGAMENTO: Readonly<Partial<Record<keyof PlanoPagamento, string>>> = {
  entradaValor: 'entrada', entradaVezes: 'divisão da entrada', dataPedidoFabrica: 'data do pedido à fábrica', contaEntradaId: 'conta da entrada',
  modalidade: 'modalidade do saldo', parcelasSaldo: 'parcelas do saldo', diaVencimento: 'dia do vencimento', contaSaldoId: 'conta das parcelas', notaFiscalPct: 'faturamento da nota fiscal',
};

export function ajustarPagamento(id: string, mudanca: Partial<PlanoPagamento>, autor = ''): void {
  alterarNegocio(id, (n) => ({ ...n, pagamento: { ...n.pagamento, ...mudanca } }));
  const campos = Object.entries(ROTULO_PAGAMENTO).filter(([k]) => k in mudanca).map(([, r]) => r).join(', ');
  if (autor && campos) auditarDepois(`pagamento-${id}-${campos}`, autor, 'Pagamento alterado', () => `${nomeDoNegocio(id)}: ${campos}.`);
}

/** Muda o lugar do ambiente na lista da mesa (vale também para o orçamento e o contrato). */
export function moverAmbiente(id: string, ambienteId: string, para: number): void {
  alterarNegocio(id, (n) => ({ ...n, ambientes: reposicionarAmbiente(n.ambientes, n.ambientes.findIndex((a) => a.id === ambienteId), para) }));
}

export function alternarAmbiente(id: string, ambienteId: string): void {
  alterarNegocio(id, (n) => ({ ...n, ambientes: n.ambientes.map((a) => (a.id === ambienteId ? { ...a, ativo: !a.ativo } : a)) }));
}

/** Marca a versão atual como apresentada ao cliente, com a foto dos ambientes e do valor. */
export function apresentarVersao(id: string, total: number, autor: string): void {
  alterarNegocio(id, (n) => {
    const ambientes = n.ambientes.filter((a) => a.ativo).map(({ nome, custoFabrica, cor, puxador, ferragem, observacao }) => ({ nome, custoFabrica, cor, puxador, ferragem, observacao }));
    const nova = { versao: n.versaoProjeto, situacao: 'apresentada' as const, em: new Date().toISOString(), por: autor, total, descontoPct: n.descontoPct, ambientes };
    const texto = `Orçamento ${rotuloVersao(n.versaoProjeto)} apresentado: ${brl(total)}.`;
    return { ...n, versoes: apresentar(n.versoes ?? [], nova), atividades: [novaAtividade(texto, autor, 'projeto'), ...n.atividades] };
  });
  auditar(autor, 'Versão apresentada', nomeDoNegocio(id));
}

export type TextosDoAmbiente = Pick<Ambiente, 'nome' | 'cor' | 'puxador' | 'ferragem' | 'observacao'>;

/** O projetista revisa o nome e os quatro textos que vão para o cliente. */
export function editarAmbiente(id: string, ambienteId: string, textos: TextosDoAmbiente, autor: string): void {
  alterarNegocio(id, (n) => ({ ...n, ambientes: n.ambientes.map((a) => (a.id === ambienteId ? { ...a, ...textos } : a)) }));
  auditar(autor, 'Ambiente revisado', `${nomeDoNegocio(id)}: ${textos.nome}`);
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

export type Pessoas = Pick<Negocio, 'captacaoTipo' | 'captacao' | 'arquiteto' | 'vendedora' | 'projetista' | 'rtPct' | 'proximoContato'>;

const ROTULO_PESSOA: Readonly<Record<keyof Pessoas, string>> = {
  captacaoTipo: 'quem trouxe', captacao: 'quem trouxe', arquiteto: 'arquiteto', vendedora: 'vendedor(a)', projetista: 'projetista', rtPct: 'RT', proximoContato: 'próximo contato',
};

/** Troca as pessoas do negócio (quem trouxe, arquiteto, vendedor(a), projetista), a RT e o próximo contato. */
export function definirPessoas(id: string, autor: string, mudanca: Pessoas): void {
  const antes = lerEstado().negocios.find((n) => n.id === id);
  if (!antes) return;
  const mudou = [...new Set(Object.entries(ROTULO_PESSOA).filter(([k]) => k in mudanca && JSON.stringify(Reflect.get(antes, k)) !== JSON.stringify(Reflect.get(mudanca, k))).map(([, r]) => r))];
  if (mudou.length === 0) return;
  alterarNegocio(id, (n) => ({ ...n, ...mudanca, atividades: [novaAtividade(`Pessoas atualizadas: ${mudou.join(', ')}.`, autor), ...n.atividades] }));
  auditar(autor, 'Pessoas do negócio', `${nomeDoNegocio(id)}: ${mudou.join(', ')}.`);
}

/** Emite o contrato com o próximo número; devolve o número. */
/** Emite o contrato; com `principalId`, emite um termo aditivo ao contrato daquele negócio (número com -A1, -A2…). */
export function emitirContrato(id: string, autor: string, principalId?: string): string {
  const { config, negocios } = lerEstado();
  const principal = principalId ? negocios.find((x) => x.id === principalId)?.contrato : undefined;
  const numero = principal ? numeroDoAditivo(principal.numero, principalId ?? '', negocios) : `${String(config.proximoContrato).padStart(5, '0')}/${new Date().getFullYear()}`;
  if (!principal) definir((e) => ({ ...e, config: { ...e.config, proximoContrato: e.config.proximoContrato + 1 } }));
  alterarNegocio(id, (n0) => {
    const n = entrarNaEtapa(n0, 'contrato', autor);
    // Congela os parâmetros de cálculo junto com o pagamento (o banco trava o pagamento depois da emissão).
    return { ...n, pagamento: { ...n.pagamento, parametros: config.parametros }, contrato: { numero, emitidoEm: new Date().toISOString(), emitidoPor: autor, principalId: principal ? principalId : undefined }, atividades: [novaAtividade(`${principal ? 'Termo aditivo' : 'Contrato'} ${numero} emitido.`, autor), ...n.atividades] };
  });
  auditar(autor, 'Contrato emitido', `Contrato ${numero}, ${nomeDoNegocio(id)}.`);
  return numero;
}
