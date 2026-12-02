/**
 * DMC:    FTT-30-00-10-300A
 * Título: Comercial › Base › Estado do protótipo (em memória)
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

let estado: EstadoComercial = { clientes: CLIENTES_EXEMPLO, negocios: NEGOCIOS_EXEMPLO, profissionais: PROFISSIONAIS_EXEMPLO, config: CONFIGURACAO_EXEMPLO, auditoria: [] };
const ouvintes = new Set<() => void>();
let seq = 100;

export const lerEstado = (): EstadoComercial => estado;
export const novoId = (prefixo: string): string => `${prefixo}${++seq}`;
export const hoje = (): string => new Date().toISOString().slice(0, 10);

export function definir(mudar: (e: EstadoComercial) => EstadoComercial): void {
  estado = mudar(estado);
  ouvintes.forEach((f) => f());
}

export function useComercial(): EstadoComercial {
  return useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => estado);
}

export function novaAtividade(texto: string, autor: string, tipo: Atividade['tipo'] = 'sistema'): Atividade {
  return { id: novoId('at-'), data: new Date().toISOString(), tipo, texto, autor };
}

/** Registra na trilha de auditoria (mais recente primeiro). */
export function auditar(usuario: string, acao: string, detalhe: string): void {
  const r: RegistroAuditoria = { id: novoId('au-'), data: new Date().toISOString(), usuario, acao, detalhe };
  definir((e) => ({ ...e, auditoria: [r, ...e.auditoria].slice(0, MAX_AUDITORIA) }));
}

export function alterarNegocio(id: string, mudar: (n: Negocio) => Negocio): void {
  definir((e) => ({ ...e, negocios: e.negocios.map((n) => (n.id === id ? mudar(n) : n)) }));
}
