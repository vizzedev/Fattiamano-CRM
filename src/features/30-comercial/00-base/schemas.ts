/**
 * DMC:    FTT-30-00-00-100A
 * Título: Comercial › Base › Tipos do domínio comercial
 * BREX:   FTT-00-00-00-022A
 */
export type TipoNegocio = 'planejados' | 'soltos';

export const ETAPAS_PLANEJADOS = [
  'contato',
  'projeto',
  'apresentacao',
  'devolutiva',
  'alteracao',
  'reapresentacao',
  'congelado',
  'fechamento',
] as const;

export const ETAPAS_SOLTOS = ['contato', 'envio_proposta', 'retorno', 'fechamento'] as const;

export type EtapaPlanejados = (typeof ETAPAS_PLANEJADOS)[number];
export type EtapaSoltos = (typeof ETAPAS_SOLTOS)[number];
export type Etapa = EtapaPlanejados | EtapaSoltos;

export const ROTULO_ETAPA: Readonly<Record<Etapa, string>> = {
  contato: 'Contato',
  projeto: 'Envio ou criação do projeto',
  apresentacao: 'Apresentação da proposta',
  devolutiva: 'Devolutiva do cliente',
  alteracao: 'Alteração',
  reapresentacao: 'Reapresentação da proposta',
  congelado: 'Congelado',
  fechamento: 'Fechamento',
  envio_proposta: 'Envio de proposta',
  retorno: 'Retorno do cliente',
};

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

export interface Cliente {
  readonly id: string;
  readonly nome: string;
  readonly telefone: string;
  readonly email: string;
  readonly documento: string;
  readonly endereco: string;
  readonly origem: Origem;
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

export interface Negocio {
  readonly id: string;
  readonly clienteId: string;
  readonly titulo: string;
  readonly tipo: TipoNegocio;
  readonly etapa: Etapa;
  readonly situacao: SituacaoNegocio;
  readonly vendedora: string;
  readonly projetista: string;
  readonly captacao: string;
  readonly arquiteto: string;
  readonly proximoContato: string; // ISO (data)
  readonly ultimoContato: string; // ISO (data)
  readonly versaoProjeto: number;
  readonly ambientes: readonly Ambiente[];
  readonly descontoPct: number;
  readonly parcelasSaldo: number;
  readonly aprovacao?: PedidoAprovacao | undefined;
  readonly atividades: readonly Atividade[];
  readonly motivoPerda?: string | undefined;
  readonly retomarEm?: string | undefined;
}
