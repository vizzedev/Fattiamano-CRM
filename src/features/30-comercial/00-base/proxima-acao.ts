/**
 * DMC:    FTT-30-00-30-200A
 * Título: Comercial › Base › Botão principal do card e lista "Para fazer hoje"
 * BREX:   FTT-00-00-00-022A
 */
import { compromissoDaEtapa, COMPROMISSO_DA_ETAPA, PENDENTES, ROTULO_COMPROMISSO, statusDoNegocio } from './etapas';
import type { Compromisso, Negocio, StatusEtapa, TipoCompromisso } from './schemas';

export type IdAcao =
  | 'registrar_contato' | 'qualificar' | 'agendar' | 'confirmar' | 'realizar' | 'classificar' | 'reagendar'
  | 'projeto_pronto' | 'agendar_apresentacao' | 'depois_apresentacao' | 'versao_pronta' | 'abrir_mesa'
  | 'emitir_contrato' | 'marcar_assinado' | 'retomar';

export interface Acao {
  readonly id: IdAcao;
  readonly rotulo: string;
  readonly tipo?: TipoCompromisso | undefined; // compromisso que a ação agenda
}

const VERBO: Readonly<Record<TipoCompromisso, string>> = { visita: 'visita', briefing: 'briefing', apresentacao: 'apresentação' };

function depoisDeRealizado(tipo: TipoCompromisso): Acao | null {
  if (tipo === 'visita') return { id: 'classificar', rotulo: 'Classificar o cliente' };
  return tipo === 'apresentacao' ? { id: 'depois_apresentacao', rotulo: 'Definir próximo passo' } : null;
}

/** Compromisso com data: confirmar antes do dia; marcar como feito no dia ou depois. */
function acaoDePendente(tipo: TipoCompromisso, c: Compromisso | undefined, hojeIso: string): Acao {
  const jaChegou = (c?.inicio ?? '').slice(0, 10) <= hojeIso.slice(0, 10);
  if (!jaChegou) return c?.status === 'confirmado' ? { id: 'reagendar', rotulo: `Remarcar ${VERBO[tipo]}`, tipo } : { id: 'confirmar', rotulo: 'Confirmar presença' };
  return { id: 'realizar', rotulo: tipo === 'visita' ? 'Marcar como realizada' : 'Marcar como realizado' };
}

function acaoDeCompromisso(tipo: TipoCompromisso, c: Compromisso | undefined, hojeIso: string): Acao | null {
  const status = c?.status ?? 'a_agendar';
  if (status === 'a_agendar') return { id: 'agendar', rotulo: `Agendar ${VERBO[tipo]}`, tipo };
  if (status === 'nao_compareceu' || status === 'cancelado') return { id: 'reagendar', rotulo: `Reagendar ${VERBO[tipo]}`, tipo };
  return status === 'realizado' ? depoisDeRealizado(tipo) : acaoDePendente(tipo, c, hojeIso);
}

const POR_STATUS: Partial<Readonly<Record<StatusEtapa, Acao>>> = {
  novo: { id: 'registrar_contato', rotulo: 'Registrar contato' },
  em_contato: { id: 'qualificar', rotulo: 'Qualificar' },
  qualificado: { id: 'agendar', rotulo: 'Agendar visita', tipo: 'visita' },
  em_desenvolvimento: { id: 'projeto_pronto', rotulo: 'Marcar projeto pronto' },
  pronto: { id: 'agendar_apresentacao', rotulo: 'Agendar apresentação', tipo: 'apresentacao' },
  em_revisao: { id: 'versao_pronta', rotulo: 'Nova versão pronta' },
  versao_pronta: { id: 'agendar_apresentacao', rotulo: 'Agendar reapresentação', tipo: 'apresentacao' },
  em_negociacao: { id: 'abrir_mesa', rotulo: 'Abrir mesa de negociação' },
  aguardando_aprovacao: { id: 'abrir_mesa', rotulo: 'Abrir mesa de negociação' },
  aprovado: { id: 'emitir_contrato', rotulo: 'Emitir contrato' },
  a_emitir: { id: 'emitir_contrato', rotulo: 'Emitir contrato' },
  emitido: { id: 'marcar_assinado', rotulo: 'Marcar como assinado' },
};

/** O próximo passo do card: o botão principal. Null quando não há o que fazer. */
export function acaoPrincipal(n: Negocio, hojeIso: string): Acao | null {
  if (n.situacao === 'perdido') return null;
  if (n.etapa === 'nutricao') return { id: 'retomar', rotulo: 'Retomar contato' };
  const tipo = COMPROMISSO_DA_ETAPA[n.etapa];
  if (tipo) return acaoDeCompromisso(tipo, compromissoDaEtapa(n), hojeIso);
  return POR_STATUS[statusDoNegocio(n)] ?? null;
}

export interface Tarefa {
  readonly negocioId: string;
  readonly hora: string; // 'HH:mm' ou vazio
  readonly texto: string;
  readonly urgente: boolean;
}

function amanha(hojeIso: string): string {
  return new Date(Date.parse(hojeIso.slice(0, 10)) + 86_400_000).toISOString().slice(0, 10);
}

const DEPOIS: Partial<Readonly<Record<TipoCompromisso, string>>> = { visita: 'Classificar a visita', apresentacao: 'Definir o passo depois da apresentação' };

function tarefaDeCompromisso(n: Negocio, hojeIso: string): Tarefa | null {
  const c = compromissoDaEtapa(n);
  if (!c) return null;
  const nome = ROTULO_COMPROMISSO[c.tipo];
  const depois = DEPOIS[c.tipo];
  if (c.status === 'realizado') return depois ? { negocioId: n.id, hora: '', texto: depois, urgente: false } : null;
  if (!PENDENTES.has(c.status)) return null;
  const dia = c.inicio.slice(0, 10);
  if (dia === hojeIso.slice(0, 10)) return { negocioId: n.id, hora: c.inicio.slice(11, 16), texto: `${nome} hoje`, urgente: false };
  const confirmar = c.status !== 'confirmado' && dia === amanha(hojeIso);
  return confirmar ? { negocioId: n.id, hora: '', texto: `Confirmar ${nome.toLowerCase()} de amanhã`, urgente: false } : null;
}

/** "Para fazer hoje": compromissos do dia, confirmações, classificações e atrasos. */
export function tarefasDoDia(negocios: readonly Negocio[], hojeIso: string, alerta: (n: Negocio) => string | null): readonly Tarefa[] {
  const lista: Tarefa[] = [];
  for (const n of negocios) {
    if (n.situacao === 'perdido') continue;
    const t = tarefaDeCompromisso(n, hojeIso);
    if (t) lista.push(t);
    const a = alerta(n);
    if (a && !t) lista.push({ negocioId: n.id, hora: '', texto: a, urgente: true });
  }
  return lista.sort((x, y) => Number(y.urgente) - Number(x.urgente) || (x.hora || '99').localeCompare(y.hora || '99'));
}
