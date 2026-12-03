/**
 * DMC:    FTT-30-00-10-300A
 * Título: Comercial › Base › Estado do comercial (em memória, gravado no banco quando há sincronia)
 * BREX:   FTT-00-00-00-022A
 */
import { useSyncExternalStore } from 'react';
import { CLIENTES_EXEMPLO, CONFIGURACAO_EXEMPLO, NEGOCIOS_EXEMPLO, PROFISSIONAIS_EXEMPLO } from './exemplos';
import type { Atividade, Cliente, Configuracao, Negocio, Profissional, RegistroAuditoria } from './schemas';

export interface EstadoComercial {
  readonly clientes: readonly Cliente[];
  readonly negocios: readonly Negocio[];
  readonly profissionais: readonly Profissional[];
  readonly config: Configuracao;
  readonly auditoria: readonly RegistroAuditoria[];
}

const MAX_AUDITORIA = 500;

type Observador = (antes: EstadoComercial, depois: EstadoComercial) => void;

let estado: EstadoComercial = { clientes: CLIENTES_EXEMPLO, negocios: NEGOCIOS_EXEMPLO, profissionais: PROFISSIONAIS_EXEMPLO, config: CONFIGURACAO_EXEMPLO, auditoria: [] };
const ouvintes = new Set<() => void>();
let observador: Observador | null = null;

export const lerEstado = (): EstadoComercial => estado;
/** Id novo; é um UUID para valer também no banco. */
export const novoId = (): string => crypto.randomUUID();
export const hoje = (): string => new Date().toISOString().slice(0, 10);

export function definir(mudar: (e: EstadoComercial) => EstadoComercial): void {
  const antes = estado;
  estado = mudar(estado);
  observador?.(antes, estado);
  ouvintes.forEach((f) => f());
}

/** Troca o estado inteiro (dados lidos do banco) sem disparar gravação. */
export function carregarEstado(novo: EstadoComercial): void {
  estado = novo;
  ouvintes.forEach((f) => f());
}

/** Quem grava as mudanças no banco; null volta ao protótipo em memória. */
export function observarMudancas(f: Observador | null): void {
  observador = f;
}

export function useComercial(): EstadoComercial {
  return useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => estado);
}

export function novaAtividade(texto: string, autor: string, tipo: Atividade['tipo'] = 'sistema'): Atividade {
  return { id: novoId(), data: new Date().toISOString(), tipo, texto, autor };
}

/** Registra na trilha de auditoria (mais recente primeiro). */
export function auditar(usuario: string, acao: string, detalhe: string): void {
  const r: RegistroAuditoria = { id: novoId(), data: new Date().toISOString(), usuario, acao, detalhe };
  definir((e) => ({ ...e, auditoria: [r, ...e.auditoria].slice(0, MAX_AUDITORIA) }));
}

export function alterarNegocio(id: string, mudar: (n: Negocio) => Negocio): void {
  definir((e) => ({ ...e, negocios: e.negocios.map((n) => (n.id === id ? mudar(n) : n)) }));
}
