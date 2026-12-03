/**
 * DMC:    FTT-30-00-70-310A
 * Título: Comercial › Banco › Sincronia: carrega do Supabase e grava cada mudança da tela
 * BREX:   FTT-00-00-00-022A
 *
 * A tela continua trabalhando no estado em memória (resposta imediata). Cada mudança vira um plano de
 * operações, gravado em fila. Depois de gravar, os dados são relidos do banco; se o banco recusar,
 * o aviso aparece e a tela volta ao que está gravado.
 */
import { useSyncExternalStore } from 'react';
import { carregarEstado, lerEstado, observarMudancas, type EstadoComercial } from '../store';
import { carregarComercial, executarPlano } from './api';
import { planoDeGravacao } from './plano';

export type ModoDados = 'exemplo' | 'banco';

export interface EstadoSincronia {
  readonly modo: ModoDados;
  readonly carregando: boolean;
  readonly gravando: boolean;
  readonly erro: string;
}

const ESPERA_RECARGA_MS = 800;

let atual: EstadoSincronia = { modo: 'exemplo', carregando: false, gravando: false, erro: '' };
const ouvintes = new Set<() => void>();
let fila: Promise<void> = Promise.resolve();
let pendentes = 0;
let recarga: ReturnType<typeof setTimeout> | undefined;
let exemplo: EstadoComercial | null = null;

function mudar(parte: Partial<EstadoSincronia>): void {
  atual = { ...atual, ...parte };
  ouvintes.forEach((f) => f());
}

const mensagem = (e: unknown): string => (e instanceof Error ? e.message : String(e));

async function recarregar(): Promise<void> {
  try {
    carregarEstado(await carregarComercial());
  } catch (e) {
    mudar({ erro: mensagem(e) });
  }
}

function agendarRecarga(): void {
  clearTimeout(recarga);
  recarga = setTimeout(() => { if (pendentes === 0) void recarregar(); }, ESPERA_RECARGA_MS);
}

function gravar(antes: EstadoComercial, depois: EstadoComercial): void {
  let plano;
  try {
    plano = planoDeGravacao(antes, depois);
  } catch (e) {
    mudar({ erro: mensagem(e) });
    carregarEstado(antes);
    return;
  }
  if (plano.length === 0) return;
  pendentes += 1;
  mudar({ gravando: true });
  fila = fila
    .then(() => executarPlano(plano))
    .then(() => { mudar({ erro: '' }); })
    .catch((e: unknown) => { mudar({ erro: `Não foi gravado: ${mensagem(e)}` }); })
    .finally(() => {
      pendentes -= 1;
      if (pendentes === 0) mudar({ gravando: false });
      agendarRecarga();
    });
}

/** Liga o comercial ao banco: lê tudo e passa a gravar cada mudança. */
export async function iniciarSincronia(): Promise<void> {
  if (atual.modo === 'banco' || atual.carregando) return;
  exemplo ??= lerEstado();
  mudar({ carregando: true, erro: '' });
  try {
    carregarEstado(await carregarComercial());
    observarMudancas(gravar);
    mudar({ modo: 'banco', carregando: false });
  } catch (e) {
    mudar({ carregando: false, erro: `Não foi possível ler o banco: ${mensagem(e)}` });
  }
}

/** Desliga (ao sair): para de gravar e volta aos dados de exemplo. */
export function pararSincronia(): void {
  observarMudancas(null);
  clearTimeout(recarga);
  if (exemplo) carregarEstado(exemplo);
  mudar({ modo: 'exemplo', carregando: false, gravando: false, erro: '' });
}

export function limparErro(): void {
  mudar({ erro: '' });
}

export function useSincronia(): EstadoSincronia {
  return useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => atual);
}
