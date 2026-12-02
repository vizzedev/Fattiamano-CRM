/**
 * DMC:    FTT-30-70-80-200A
 * Título: Comercial › Gestão › Rotina: prazo de cada negócio e filas (vencidas, hoje, próximos 3 dias, travados)
 * BREX:   FTT-00-00-00-022A
 *
 * Mesma ideia da tela Rotina & Tarefas do app da equipe: nenhum negócio aberto fica sem
 * próxima ação, data e responsável.
 */
import { compromissoDaEtapa, PENDENTES, statusDoNegocio } from '../00-base/etapas';
import { somarDias } from '../00-base/google-agenda';
import { DIAS_ALERTA_PARADO } from '../00-base/logic';
import type { Negocio } from '../00-base/schemas';

export const DIAS_PROXIMOS = 3;

const somarDiasIso = (iso: string, dias: number): string => somarDias(iso.slice(0, 10), dias);

/** Data em que o negócio precisa de alguém: compromisso, bloqueio, prazo do projeto, retomada ou limite de parado. */
export function prazoDoNegocio(n: Negocio): string {
  const c = compromissoDaEtapa(n);
  if (c && c.inicio !== '' && PENDENTES.has(c.status)) return c.inicio.slice(0, 10);
  if (n.bloqueio) return n.bloqueio.previsao;
  if (n.etapa === 'projeto' && n.prazoProjeto) return n.prazoProjeto;
  if (n.etapa === 'nutricao' && n.retomarEm) return n.retomarEm;
  return somarDiasIso(n.etapaDesde, DIAS_ALERTA_PARADO);
}

export type Fila = 'vencidas' | 'hoje' | 'proximos' | 'depois';

export function filaDoPrazo(prazo: string, hojeIso: string): Fila {
  const hoje = hojeIso.slice(0, 10);
  if (prazo < hoje) return 'vencidas';
  if (prazo === hoje) return 'hoje';
  return prazo <= somarDiasIso(hoje, DIAS_PROXIMOS) ? 'proximos' : 'depois';
}

export interface ItemRotina {
  readonly negocio: Negocio;
  readonly prazo: string;
  readonly fila: Fila;
}

export interface Rotina {
  readonly itens: readonly ItemRotina[];
  readonly contagem: Readonly<Record<Fila, number>>;
  readonly travados: readonly Negocio[];
}

/** Itens abertos ordenados por prazo, contagem por fila e cards bloqueados. */
export function montarRotina(negocios: readonly Negocio[], hojeIso: string): Rotina {
  const abertos = negocios.filter((n) => n.situacao === 'aberto');
  const itens = abertos
    .map((negocio): ItemRotina => { const prazo = prazoDoNegocio(negocio); return { negocio, prazo, fila: filaDoPrazo(prazo, hojeIso) }; })
    .sort((a, b) => a.prazo.localeCompare(b.prazo));
  const contagem = { vencidas: 0, hoje: 0, proximos: 0, depois: 0 };
  for (const i of itens) contagem[i.fila] += 1;
  return { itens, contagem, travados: abertos.filter((n) => n.bloqueio !== undefined) };
}

export interface PautaReuniao {
  readonly leadsSemContato: readonly Negocio[];
  readonly semRetorno: readonly Negocio[];
  readonly contratosAEmitir: readonly Negocio[];
}

/** Pauta da reunião comercial: leads parados no primeiro contato, propostas sem retorno e contratos a emitir. */
export function pautaDaReuniao(negocios: readonly Negocio[]): PautaReuniao {
  const abertos = negocios.filter((n) => n.situacao === 'aberto');
  return {
    leadsSemContato: abertos.filter((n) => n.etapa === 'lead' && n.status === 'novo'),
    semRetorno: abertos.filter((n) => statusDoNegocio(n) === 'aguardando' || (n.etapa === 'negociacao' && statusDoNegocio(n) === 'em_negociacao')),
    contratosAEmitir: abertos.filter((n) => ['aprovado', 'a_emitir'].includes(statusDoNegocio(n))),
  };
}
