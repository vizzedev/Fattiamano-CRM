/**
 * DMC:    FTT-30-00-10-300A
 * Título: Comercial › Base › Estado do comercial (em memória, gravado no banco quando há sincronia)
 * BREX:   FTT-00-00-00-022A
 */
import { useSyncExternalStore } from 'react';
import { horarioDaLoja } from '@/lib/formato';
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
/** Data de hoje no horário da loja (à noite, o UTC já virou o dia). */
export const hoje = (): string => horarioDaLoja().slice(0, 10);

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

/** Índice de clientes por id, refeito só quando a lista muda: achar o cliente de cada cartão deixa de percorrer a lista inteira. */
const indiceClientes = new WeakMap<readonly Cliente[], ReadonlyMap<string, Cliente>>();

export function clienteDe(clientes: readonly Cliente[], id: string | undefined): Cliente | undefined {
  if (id === undefined) return undefined;
  let mapa = indiceClientes.get(clientes);
  if (!mapa) {
    mapa = new Map(clientes.map((c) => [c.id, c]));
    indiceClientes.set(clientes, mapa);
  }
  return mapa.get(id);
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

const ESPERA_AUDITORIA_MS = 1500;
const esperas = new Map<string, ReturnType<typeof setTimeout>>();

/**
 * Auditoria de campos que mudam a cada tecla ou arraste (RT, desconto, entrada): grava só o valor
 * final, depois de uma pausa, em vez de um registro por digitação.
 */
export function auditarDepois(chave: string, usuario: string, acao: string, detalhe: () => string): void {
  const anterior = esperas.get(chave);
  if (anterior !== undefined) clearTimeout(anterior);
  esperas.set(chave, setTimeout(() => { esperas.delete(chave); auditar(usuario, acao, detalhe()); }, ESPERA_AUDITORIA_MS));
}

/** Nome do negócio para histórico e auditoria: cliente e tipo, nunca o código interno. */
export function nomeDoNegocio(id: string): string {
  const n = estado.negocios.find((x) => x.id === id);
  if (!n) return 'Negócio';
  const cliente = estado.clientes.find((c) => c.id === n.clienteId)?.nome ?? n.titulo;
  return `${cliente} (${n.tipo === 'soltos' ? 'móveis soltos' : 'planejados'})`;
}

export function alterarNegocio(id: string, mudar: (n: Negocio) => Negocio): void {
  definir((e) => ({ ...e, negocios: e.negocios.map((n) => (n.id === id ? mudar(n) : n)) }));
}
