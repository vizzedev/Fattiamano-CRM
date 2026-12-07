/**
 * DMC:    FTT-40-00-10-200A
 * Título: Pós-venda › Base › Etapas do pós-venda e a forma de uma obra (fase 0, sem banco)
 * BREX:   FTT-00-00-00-022A
 *
 * Fase 0 do plano do pós-venda: só tipos e dados de exemplo, para aprovar a experiência.
 * Nada aqui lê ou grava no banco.
 */

export const ETAPAS_POS = [
  'aguardando_entrada', 'medicao', 'conferencia_pi', 'implantacao', 'producao',
  'frete', 'entrega', 'montagem', 'vistoria', 'ajustes', 'finalizado',
] as const;
export type EtapaPos = (typeof ETAPAS_POS)[number];

export const ROTULO_ETAPA_POS: Readonly<Record<EtapaPos, string>> = {
  aguardando_entrada: 'Aguardando entrada',
  medicao: 'Medição e conferência técnica',
  conferencia_pi: 'Conferência do PI',
  implantacao: 'Implantação na fábrica',
  producao: 'Em produção',
  frete: 'Frete',
  entrega: 'Entrega e descarga',
  montagem: 'Montagem',
  vistoria: 'Vistoria e termo de entrega',
  ajustes: 'Ajustes de 60 dias',
  finalizado: 'Finalizado',
};

/** Quem cuida de cada etapa (texto do cabeçalho da coluna). */
export const RESPONSAVEL_ETAPA_POS: Readonly<Record<EtapaPos, string>> = {
  aguardando_entrada: 'Financeiro',
  medicao: 'Projetista',
  conferencia_pi: 'Gerente de projetos',
  implantacao: 'Gerente de projetos',
  producao: 'Coordenação do pós-venda',
  frete: 'Coordenação do pós-venda',
  entrega: 'Montadores',
  montagem: 'Montadores',
  vistoria: 'Coordenação do pós-venda',
  ajustes: 'Coordenação do pós-venda',
  finalizado: 'Diretoria',
};

/** Prazo combinado de cada etapa, em dias: passou disso, a obra aparece como parada. */
export const SLA_ETAPA_POS: Readonly<Record<EtapaPos, number>> = {
  aguardando_entrada: 30, medicao: 5, conferencia_pi: 3, implantacao: 2, producao: 30,
  frete: 7, entrega: 2, montagem: 10, vistoria: 3, ajustes: 60, finalizado: 0,
};

/** O botão de próximo passo do cartão, por etapa (a última não tem). */
export const PROXIMO_PASSO_POS: Readonly<Record<EtapaPos, string | null>> = {
  aguardando_entrada: 'Confirmar entrada paga', medicao: 'Concluir medição', conferencia_pi: 'PI conferido',
  implantacao: 'Pedido implantado', producao: 'Pedido despachado', frete: 'Mercadoria chegou', entrega: 'Descarga conferida',
  montagem: 'Montagem concluída', vistoria: 'Termo assinado', ajustes: 'Encerrar a obra', finalizado: null,
};

export type SituacaoPedido = 'rascunho' | 'enviado' | 'confirmado' | 'producao' | 'despachado' | 'entregue';

export const ROTULO_PEDIDO: Readonly<Record<SituacaoPedido, string>> = {
  rascunho: 'Rascunho', enviado: 'Enviado', confirmado: 'Confirmado', producao: 'Em produção', despachado: 'Despachado', entregue: 'Entregue',
};

export interface PedidoFabrica {
  readonly numero: string;
  readonly ambientes: readonly string[];
  readonly custo: number;
  readonly situacao: SituacaoPedido;
  /** Dia em que o pedido foi implantado (confirmado) na fábrica: marca a comissão dos projetistas. */
  readonly implantadoEm?: string;
  readonly previsaoDespacho?: string;
}

export interface Frete {
  readonly transportadora: string;
  readonly saida?: string;
  readonly previsao: string;
  readonly chegada?: string;
}

export type SituacaoAmbiente = 'aguardando' | 'descarregado' | 'montando' | 'concluido';

export const ROTULO_AMBIENTE: Readonly<Record<SituacaoAmbiente, string>> = {
  aguardando: 'Aguardando', descarregado: 'Descarregado', montando: 'Montando', concluido: 'Concluído',
};

export interface AmbienteObra {
  readonly nome: string;
  /** Valor da nota fiscal do ambiente: base dos 5% da montagem. */
  readonly valorNf: number;
  readonly equipe?: string;
  readonly agendadoPara?: string;
  readonly situacao: SituacaoAmbiente;
  readonly fotos: number;
  readonly concluidoEm?: string;
}

export interface TermoEntrega {
  readonly forma: 'assinatura' | 'whatsapp';
  readonly em: string;
  readonly por: string;
}

export interface ItemPosObra {
  readonly data: string;
  readonly descricao: string;
  readonly feito: boolean;
}

export interface Obra {
  readonly id: string;
  readonly codigo: string;
  readonly cliente: string;
  readonly cidade: string;
  readonly vendedora: string;
  readonly projetista: string;
  readonly arquiteto?: string;
  readonly etapa: EtapaPos;
  /** Status dentro da etapa (faixas.ts); sem ele, o primeiro da etapa. */
  readonly status?: string | undefined;
  readonly diasNaEtapa: number;
  readonly assinadoEm: string;
  readonly valorContrato: number;
  readonly entrada: number;
  readonly entradaVezes: number;
  /** Quantas parcelas da entrada já foram pagas. */
  readonly entradaPagas: number;
  readonly saldoVezes: number;
  readonly saldoPagas: number;
  readonly custoFabrica: number;
  readonly pedidos: readonly PedidoFabrica[];
  readonly frete?: Frete;
  readonly ambientes: readonly AmbienteObra[];
  readonly termo?: TermoEntrega;
  readonly posObra: readonly ItemPosObra[];
}
