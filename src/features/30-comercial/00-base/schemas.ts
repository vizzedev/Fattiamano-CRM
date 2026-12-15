/**
 * DMC:    FTT-30-00-00-100A
 * Título: Comercial › Base › Tipos do domínio comercial
 * BREX:   FTT-00-00-00-022A
 */
import type { Briefing, ModeloBriefing } from '../80-fila/briefing';
import type { Parametros } from '../30-negociacao/logic';
import type { PlanoPagamento } from '../30-negociacao/pagamento';
import type { CorDePlanejados } from '../90-promob/cores';
import type { VersaoApresentada } from '../90-promob/versoes';

export type TipoNegocio = 'planejados' | 'soltos';

export const ETAPAS_PLANEJADOS = ['lead', 'visita', 'briefing', 'projeto', 'apresentacao', 'ajustes', 'negociacao', 'contrato', 'nutricao'] as const;
export const ETAPAS_SOLTOS = ['lead', 'visita', 'negociacao', 'contrato', 'nutricao'] as const;

export type Etapa = (typeof ETAPAS_PLANEJADOS)[number];

export const ROTULO_ETAPA: Readonly<Record<Etapa, string>> = {
  lead: 'Lead',
  visita: 'Visita à loja',
  briefing: 'Briefing',
  projeto: 'Projeto',
  apresentacao: 'Apresentação',
  ajustes: 'Ajustes',
  negociacao: 'Negociação',
  contrato: 'Contrato',
  nutricao: 'Nutrição',
};

/** Perfis que podem ser donos de uma etapa do funil. */
export const PAPEIS_DE_ETAPA = ['vendedor', 'projetista', 'gerente_comercial', 'diretoria'] as const;
export type PapelDeEtapa = (typeof PAPEIS_DE_ETAPA)[number];
export type ResponsaveisEtapa = Readonly<Record<Etapa, PapelDeEtapa>>;

/** Compromissos com data marcada: cada um é uma etapa do funil. */
export const TIPOS_COMPROMISSO = ['visita', 'briefing', 'apresentacao'] as const;
export type TipoCompromisso = (typeof TIPOS_COMPROMISSO)[number];

export const STATUS_COMPROMISSO = ['a_agendar', 'agendado', 'confirmado', 'remarcado', 'realizado', 'nao_compareceu', 'cancelado'] as const;
export type StatusCompromisso = (typeof STATUS_COMPROMISSO)[number];

export interface Compromisso {
  readonly id: string;
  readonly tipo: TipoCompromisso;
  readonly status: StatusCompromisso;
  readonly inicio: string; // 'AAAA-MM-DDTHH:mm' no horário da loja; vazio se ainda não marcado
  readonly duracaoMin: number;
  readonly local: string;
  readonly responsavel: string;
  readonly observacao: string;
}

/** Status guardados no próprio negócio (etapas sem compromisso). */
export const STATUS_MANUAL = ['novo', 'em_contato', 'qualificado', 'em_desenvolvimento', 'pronto', 'em_revisao', 'versao_pronta', 'aguardando'] as const;
export type StatusManual = (typeof STATUS_MANUAL)[number];
/** Status calculados (negociação e contrato). */
export type StatusCalculado = 'em_negociacao' | 'aguardando_aprovacao' | 'aprovado' | 'a_emitir' | 'emitido' | 'assinado';
export type StatusEtapa = StatusCompromisso | StatusManual | StatusCalculado;

export type SituacaoNegocio = 'aberto' | 'ganho' | 'perdido';
export type Origem = 'instagram' | 'whatsapp' | 'indicacao' | 'arquiteto' | 'loja' | 'site';

export const ROTULO_ORIGEM: Readonly<Record<Origem, string>> = {
  instagram: 'Instagram',
  whatsapp: 'WhatsApp',
  indicacao: 'Indicação',
  arquiteto: 'Arquiteto',
  loja: 'Visita à loja',
  site: 'Site',
};

export type TipoPessoa = 'pf' | 'pj';

/** Endereço em partes (o texto completo do cliente é montado a partir delas). */
export interface EnderecoPartes {
  readonly cep: string; // 00000-000
  readonly logradouro: string;
  readonly numero: string;
  readonly complemento: string;
  readonly bairro: string;
  readonly cidade: string;
  readonly uf: string;
}

export interface Cliente {
  readonly id: string;
  readonly tipoPessoa: TipoPessoa;
  readonly nome: string;
  readonly telefone: string;
  readonly email: string;
  readonly documento: string; // CPF ou CNPJ
  readonly endereco: string; // residencial ou sede (cláusula 1.1)
  readonly enderecoObra: string; // entrega e montagem (cláusula 2.1)
  /** Partes do endereço; valem só enquanto montam o mesmo texto de `endereco` (cadastro antigo não tem). */
  readonly enderecoPartes?: EnderecoPartes | undefined;
  readonly enderecoObraPartes?: EnderecoPartes | undefined;
  readonly origem: Origem;
}

export const TIPOS_PROFISSIONAL = ['arquiteto', 'indicador', 'projetista', 'vendedora', 'gerente_comercial', 'gerente_projetos'] as const;
export type TipoProfissional = (typeof TIPOS_PROFISSIONAL)[number];

export const ROTULO_PROFISSIONAL: Readonly<Record<TipoProfissional, string>> = {
  arquiteto: 'Arquiteto(a)',
  indicador: 'Indicador(a)',
  projetista: 'Projetista',
  vendedora: 'Vendedor(a)',
  gerente_comercial: 'Gerente comercial',
  gerente_projetos: 'Gerente de projetos',
};

export interface Profissional {
  readonly id: string;
  readonly tipo: TipoProfissional;
  readonly nome: string;
  readonly escritorio: string;
  readonly telefone: string;
  readonly email: string;
  readonly documento: string;
  readonly chavePix: string;
  /** RT padrão (arquiteto) ou comissão de indicação; vazio usa os parâmetros. */
  readonly percentualPadrao?: number | undefined;
  readonly ativo: boolean;
  /** Login ligado (vendedor ou projetista). Só a diretoria liga, em Usuários e acessos. */
  readonly perfilId?: string | undefined;
}

/** Quem trouxe o contato. */
export type TipoCaptacao = 'vendedora' | 'arquiteto' | 'indicador';

export const ROTULO_CAPTACAO: Readonly<Record<TipoCaptacao, string>> = {
  vendedora: 'Vendedor(a)',
  arquiteto: 'Arquiteto(a)',
  indicador: 'Indicação',
};

export interface ContaBancaria {
  readonly id: string;
  readonly apelido: string;
  readonly banco: string;
  readonly agencia: string;
  readonly conta: string;
  readonly titular: string;
  readonly documento: string;
}

export interface Prazos {
  readonly entregaDias: number;
  readonly inicioMontagemDiasUteis: number;
  readonly conclusaoMontagemDias: number;
  readonly avariaDias: number;
  readonly validadeOrcamentoDias: number;
}

export interface Empresa {
  readonly cabecalho: string;
  readonly razaoSocial: string;
  readonly cnpj: string;
  readonly endereco: string; // sede (contrato)
  readonly enderecoLoja: string; // loja (orçamento)
  readonly cidade: string;
  readonly fabrica: string;
  readonly origemFabrica: string;
  readonly foro: string;
}

/** Pedido de orçamento à equipe de projetos (a fila). A situação é deduzida do negócio. */
export interface PedidoOrcamento {
  readonly descricao: string;
  /** AAAA-MM-DD: quando o cliente espera ver o orçamento (vazio = sem data). */
  readonly prazo: string;
  readonly pedidoPor: string;
  readonly pedidoEm: string; // ISO
}

export interface Configuracao {
  readonly empresa: Empresa;
  readonly parametros: Parametros;
  readonly prazos: Prazos;
  readonly contas: readonly ContaBancaria[];
  readonly contaFabricaId: string;
  readonly proximoContrato: number;
  /** Perfil que cuida de cada etapa do funil. */
  readonly responsaveis: ResponsaveisEtapa;
  /** Perguntas do briefing de planejados; vazio usa o modelo de partida. */
  readonly modeloBriefing?: ModeloBriefing | undefined;
  /** Catálogo de cores do Promob; vazio usa as cores de partida. */
  readonly cores?: readonly CorDePlanejados[] | undefined;
  /** Visualização: o vendedor vê o funil todo (e filtra os seus) ou só os próprios negócios. Sem valor: vê tudo. */
  readonly vendedorVeTodoFunil?: boolean | undefined;
}

export interface RegistroAuditoria {
  readonly id: string;
  readonly data: string; // ISO
  readonly usuario: string;
  readonly acao: string;
  readonly detalhe: string;
}

export interface Contrato {
  readonly numero: string; // NNNNN/AAAA; termo aditivo: NNNNN/AAAA-A1, -A2…
  readonly emitidoEm: string; // ISO
  readonly emitidoPor: string;
  /** Termo aditivo: o negócio que tem o contrato principal (mesmo endereço da obra). */
  readonly principalId?: string | undefined;
}

export interface Ambiente {
  readonly id: string;
  readonly ordem: number;
  readonly nome: string;
  readonly custoFabrica: number;
  readonly cor: string;
  readonly puxador: string;
  readonly ferragem: string;
  readonly observacao: string;
  readonly ativo: boolean;
}

export type TipoAtividade = 'contato' | 'visita' | 'reuniao' | 'projeto' | 'sistema';

export interface Atividade {
  readonly id: string;
  readonly data: string; // ISO
  readonly tipo: TipoAtividade;
  readonly texto: string;
  readonly autor: string;
}

export type SituacaoAprovacao = 'pendente' | 'aprovada' | 'recusada';

export interface PedidoAprovacao {
  readonly descontoPct: number;
  readonly situacao: SituacaoAprovacao;
  readonly pedidoPor: string;
  readonly decididoPor?: string | undefined;
  readonly motivo?: string | undefined;
}

/** Motivos de bloqueio do card (vindos do app da equipe). */
export const MOTIVOS_BLOQUEIO = [
  'Aguardando cliente', 'Aguardando aprovação do projeto', 'Aguardando medida ou informação', 'Aguardando pagamento',
  'Aguardando fábrica', 'Aguardando disponibilidade da obra', 'Aguardando material', 'Aguardando correção técnica', 'Outro',
] as const;
export type MotivoBloqueio = (typeof MOTIVOS_BLOQUEIO)[number];

/** Card parado de propósito: o que falta, até quando e o que fazer depois. */
export interface Bloqueio {
  readonly motivo: MotivoBloqueio;
  readonly previsao: string; // ISO (data) prevista para destravar
  readonly proximaAcao: string;
  readonly desde: string; // ISO (data)
}

export interface Negocio {
  readonly id: string;
  readonly clienteId: string;
  readonly titulo: string;
  readonly tipo: TipoNegocio;
  readonly etapa: Etapa;
  readonly etapaDesde: string; // ISO (data) em que entrou na etapa
  readonly status: StatusManual;
  readonly compromissos: readonly Compromisso[];
  readonly prazoProjeto?: string | undefined; // ISO (data)
  readonly assinadoEm?: string | undefined; // ISO (data)
  readonly situacao: SituacaoNegocio;
  readonly vendedora: string;
  readonly projetista: string;
  readonly captacaoTipo: TipoCaptacao;
  readonly captacao: string; // nome de quem trouxe
  readonly arquiteto: string;
  readonly rtPct: number; // RT do arquiteto neste negócio
  readonly proximoContato: string; // ISO (data)
  readonly ultimoContato: string; // ISO (data)
  readonly versaoProjeto: number;
  readonly ambientes: readonly Ambiente[];
  readonly descontoPct: number;
  readonly pagamento: PlanoPagamento;
  readonly contrato?: Contrato | undefined;
  readonly aprovacao?: PedidoAprovacao | undefined;
  readonly atividades: readonly Atividade[];
  readonly motivoPerda?: string | undefined;
  readonly retomarEm?: string | undefined;
  /** Ordem manual do card na coluna do funil (menor em cima); sem valor = depois dos ordenados, na ordem de chegada. */
  readonly posicao?: number | undefined;
  readonly bloqueio?: Bloqueio | undefined;
  readonly pedido?: PedidoOrcamento | undefined;
  readonly briefing?: Briefing | undefined;
  /** Versões apresentadas ao cliente (foto de cada uma). */
  readonly versoes?: readonly VersaoApresentada[] | undefined;
}
