/**
 * DMC:    FTT-30-00-20-200A
 * Título: Comercial › Base › Status de cada etapa e próxima ação do card
 * BREX:   FTT-00-00-00-022A
 */
import {
  STATUS_COMPROMISSO,
  type PapelDeEtapa,
  type ResponsaveisEtapa,
  type Compromisso,
  type Etapa,
  type Negocio,
  type StatusEtapa,
  type StatusManual,
  type TipoCompromisso,
} from './schemas';

/** Etapa em que cada compromisso acontece (e vice-versa). */
export const COMPROMISSO_DA_ETAPA: Partial<Readonly<Record<Etapa, TipoCompromisso>>> = {
  visita: 'visita',
  briefing: 'briefing',
  apresentacao: 'apresentacao',
};

export const ROTULO_COMPROMISSO: Readonly<Record<TipoCompromisso, string>> = {
  visita: 'Visita à loja',
  briefing: 'Briefing',
  apresentacao: 'Apresentação do projeto',
};

/** Status que a vendedora escolhe direto no card, por etapa. */
export const STATUS_DA_ETAPA: Readonly<Record<Etapa, readonly StatusEtapa[]>> = {
  lead: ['novo', 'em_contato', 'qualificado'],
  visita: STATUS_COMPROMISSO,
  briefing: STATUS_COMPROMISSO,
  projeto: ['em_desenvolvimento', 'pronto'],
  apresentacao: STATUS_COMPROMISSO,
  ajustes: ['em_revisao', 'versao_pronta'],
  negociacao: [],
  contrato: [],
  nutricao: [],
};

/** Status inicial ao entrar em cada etapa sem compromisso. */
export const STATUS_INICIAL: Readonly<Record<Etapa, StatusManual>> = {
  lead: 'novo', visita: 'aguardando', briefing: 'aguardando', projeto: 'em_desenvolvimento', apresentacao: 'aguardando',
  ajustes: 'em_revisao', negociacao: 'aguardando', contrato: 'aguardando', nutricao: 'aguardando',
};

export const ROTULO_STATUS: Readonly<Record<StatusEtapa, string>> = {
  a_agendar: 'A agendar', agendado: 'Agendado', confirmado: 'Confirmado', remarcado: 'Remarcado', realizado: 'Realizado',
  nao_compareceu: 'Não compareceu', cancelado: 'Cancelado', novo: 'Novo', em_contato: 'Em contato', qualificado: 'Qualificado',
  em_desenvolvimento: 'Em desenvolvimento', pronto: 'Pronto', em_revisao: 'Em revisão', versao_pronta: 'Nova versão pronta',
  aguardando: 'Aguardando retorno', em_negociacao: 'Em negociação', aguardando_aprovacao: 'Aguardando aprovação', aprovado: 'Desconto aprovado',
  a_emitir: 'A emitir', emitido: 'Emitido', assinado: 'Assinado',
};

export type TomStatus = 'neutro' | 'primaria' | 'petroleo' | 'alerta' | 'sucesso' | 'erro';

export const TOM_STATUS: Readonly<Record<StatusEtapa, TomStatus>> = {
  a_agendar: 'primaria', agendado: 'petroleo', confirmado: 'petroleo', remarcado: 'petroleo', realizado: 'sucesso',
  nao_compareceu: 'erro', cancelado: 'erro', novo: 'primaria', em_contato: 'petroleo', qualificado: 'sucesso',
  em_desenvolvimento: 'petroleo', pronto: 'sucesso', em_revisao: 'petroleo', versao_pronta: 'sucesso', aguardando: 'neutro',
  em_negociacao: 'petroleo', aguardando_aprovacao: 'alerta', aprovado: 'sucesso', a_emitir: 'primaria', emitido: 'petroleo', assinado: 'sucesso',
};

/** Compromisso pendente: tem data e ainda não aconteceu. */
export const PENDENTES: ReadonlySet<StatusEtapa> = new Set<StatusEtapa>(['agendado', 'confirmado', 'remarcado']);

/** Último compromisso do tipo pedido. */
export function compromissoAtual(n: Negocio, tipo: TipoCompromisso): Compromisso | undefined {
  return [...n.compromissos].reverse().find((c) => c.tipo === tipo);
}

/** Compromisso da etapa em que o negócio está, se a etapa tiver um. */
export function compromissoDaEtapa(n: Negocio): Compromisso | undefined {
  const tipo = COMPROMISSO_DA_ETAPA[n.etapa];
  return tipo ? compromissoAtual(n, tipo) : undefined;
}

function statusNegociacao(n: Negocio): StatusEtapa {
  if (n.aprovacao?.situacao === 'pendente') return 'aguardando_aprovacao';
  return n.aprovacao?.situacao === 'aprovada' ? 'aprovado' : 'em_negociacao';
}

function statusContrato(n: Negocio): StatusEtapa {
  if (n.assinadoEm) return 'assinado';
  return n.contrato ? 'emitido' : 'a_emitir';
}

/** Status que aparece na etiqueta do card. */
export function statusDoNegocio(n: Negocio): StatusEtapa {
  if (n.etapa === 'negociacao') return statusNegociacao(n);
  if (n.etapa === 'contrato') return statusContrato(n);
  const tipo = COMPROMISSO_DA_ETAPA[n.etapa];
  if (!tipo) return n.status;
  return compromissoAtual(n, tipo)?.status ?? 'a_agendar';
}

export const ROTULO_PAPEL_ETAPA: Readonly<Record<PapelDeEtapa, string>> = {
  vendedor: 'Vendedor(a)', projetista: 'Projetista', gerente_comercial: 'Gerente comercial', diretoria: 'Diretoria',
};

export interface Responsavel {
  readonly papel: PapelDeEtapa;
  readonly nome: string; // pessoa do negócio; vazio quando ainda não definida
}

/** Quem cuida do negócio na etapa atual: o perfil (configurado) e a pessoa daquele negócio. */
export function responsavelDaEtapa(n: Negocio, responsaveis: ResponsaveisEtapa): Responsavel {
  const papel = responsaveis[n.etapa];
  if (papel === 'vendedor') return { papel, nome: n.vendedora };
  if (papel === 'projetista') return { papel, nome: n.projetista };
  return { papel, nome: '' };
}

/** "Gabriel · Projetista", "Projetista a definir" ou "Gerente comercial". */
export function textoResponsavel(r: Responsavel): string {
  if (r.nome) return `${r.nome} · ${ROTULO_PAPEL_ETAPA[r.papel]}`;
  return r.papel === 'projetista' || r.papel === 'vendedor' ? `${ROTULO_PAPEL_ETAPA[r.papel]} a definir` : ROTULO_PAPEL_ETAPA[r.papel];
}

const SO_DEPOIS: ReadonlySet<StatusEtapa> = new Set<StatusEtapa>(['realizado', 'nao_compareceu']);

/** Por que o status pedido ainda não pode ser marcado (vazio quando pode). `agora` no horário da loja, 'AAAA-MM-DDTHH:mm'. */
export function impedimentoDoStatus(n: Negocio, novo: StatusEtapa, agora: string): string {
  const inicio = compromissoDaEtapa(n)?.inicio ?? '';
  if (SO_DEPOIS.has(novo) && inicio > agora.slice(0, 16)) {
    const quando = `${inicio.slice(8, 10)}/${inicio.slice(5, 7)} às ${inicio.slice(11, 16)}`;
    return `Está marcado para ${quando}. Só dá para marcar "${ROTULO_STATUS[novo].toLowerCase()}" depois desse horário. Se a data mudou, remarque.`;
  }
  if (novo === 'pronto' && n.versaoProjeto === 0) return 'Importe o projeto do PROMOB antes de marcar como pronto: é dele que saem os ambientes e os valores da proposta.';
  return '';
}
