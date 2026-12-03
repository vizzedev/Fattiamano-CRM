/**
 * DMC:    FTT-30-80-00-100A
 * Título: Comercial › Fila e briefing › Pedido de orçamento: dados, situação deduzida e ordem da fila
 * BREX:   FTT-00-00-00-022A
 *
 * O pedido mora no negócio de planejados: a vendedora pede (o que o cliente quer e para quando),
 * o Planejados pega e orça. A situação não é guardada: sai da etapa, da projetista e do contrato.
 */
import { z } from 'zod';
import type { Negocio, PedidoOrcamento } from '../00-base/schemas';
import { TIPOS_CAMPO, type Briefing, type ModeloBriefing } from './briefing';

export const SITUACOES_PEDIDO = ['na_fila', 'em_projeto', 'apresentado', 'fechado', 'perdido'] as const;
export type SituacaoPedido = (typeof SITUACOES_PEDIDO)[number];

export const ROTULO_SITUACAO: Readonly<Record<SituacaoPedido, string>> = {
  na_fila: 'Na fila', em_projeto: 'Em projeto', apresentado: 'Apresentado', fechado: 'Fechado', perdido: 'Perdido',
};

export const TOM_SITUACAO: Readonly<Record<SituacaoPedido, 'alerta' | 'petroleo' | 'primaria' | 'sucesso' | 'erro'>> = {
  na_fila: 'alerta', em_projeto: 'petroleo', apresentado: 'primaria', fechado: 'sucesso', perdido: 'erro',
};

const APRESENTADO: ReadonlySet<string> = new Set(['apresentacao', 'ajustes', 'negociacao']);

export function situacaoDoPedido(n: Negocio): SituacaoPedido {
  if (n.contrato || n.situacao === 'ganho' || n.etapa === 'contrato') return 'fechado';
  if (n.situacao === 'perdido' || n.etapa === 'nutricao') return 'perdido';
  if (APRESENTADO.has(n.etapa)) return 'apresentado';
  return n.projetista ? 'em_projeto' : 'na_fila';
}

export const ABAS_FILA = ['abertos', 'fechados', 'perdidos', 'todos'] as const;
export type AbaFila = (typeof ABAS_FILA)[number];
export const ROTULO_ABA: Readonly<Record<AbaFila, string>> = { abertos: 'Em aberto', fechados: 'Fechados', perdidos: 'Perdidos', todos: 'Todos' };

export function naAba(aba: AbaFila, s: SituacaoPedido): boolean {
  if (aba === 'todos') return true;
  if (aba === 'fechados') return s === 'fechado';
  if (aba === 'perdidos') return s === 'perdido';
  return s === 'na_fila' || s === 'em_projeto' || s === 'apresentado';
}

/** Na fila primeiro; dentro da mesma situação, o prazo mais curto (sem prazo por último) e depois o mais antigo. */
const peso = (n: Negocio): number => SITUACOES_PEDIDO.indexOf(situacaoDoPedido(n));
const prazoDe = (n: Negocio): string => n.pedido?.prazo || '9999';
const pedidoEmDe = (n: Negocio): string => n.pedido?.pedidoEm ?? '';

export function ordenarFila(lista: readonly Negocio[]): Negocio[] {
  return [...lista].sort((a, b) => peso(a) - peso(b) || prazoDe(a).localeCompare(prazoDe(b)) || pedidoEmDe(a).localeCompare(pedidoEmDe(b)));
}

/** Só planejados abertos sem pedido podem pedir orçamento. */
export const podePedirOrcamento = (n: Negocio): boolean => n.tipo === 'planejados' && n.situacao === 'aberto' && !n.pedido && !n.contrato;

// ---------------------------------------------------------------- jsonb do banco
const valorSchema = z.union([z.string(), z.number(), z.boolean(), z.array(z.string()), z.null()]);
const respostasSchema = z.record(z.string(), valorSchema);

export const pedidoSchema = z.object({
  descricao: z.string().max(2000), prazo: z.string().max(10).default(''), pedidoPor: z.string().max(120), pedidoEm: z.string(),
});

export const briefingSchema = z.object({
  gerais: respostasSchema.default({}),
  ambientes: z.array(z.object({ id: z.string(), nome: z.string().max(80), valores: respostasSchema })).max(60).default([]),
  atualizadoPor: z.string().default(''),
  atualizadoEm: z.string().default(''),
});

const campoSchema = z.object({
  id: z.string().regex(/^[a-z_][a-z0-9_]*$/), rotulo: z.string().max(120), tipo: z.enum(TIPOS_CAMPO),
  opcoes: z.array(z.string().max(80)).max(40).optional(), unidade: z.string().max(10).optional(), formula: z.string().max(300).optional(),
  ajuda: z.string().max(300).optional(), ativo: z.boolean(),
});
export const modeloSchema = z.object({ gerais: z.array(campoSchema).max(80), porAmbiente: z.array(campoSchema).max(80) });

/** Lê o jsonb com segurança: o que não bater com o formato vira "sem dado". */
export const pedidoDaLinha = (bruto: unknown): PedidoOrcamento | undefined => pedidoSchema.safeParse(bruto).data;
export const briefingDaLinha = (bruto: unknown): Briefing | undefined => briefingSchema.safeParse(bruto).data;
export const modeloDaLinha = (bruto: unknown): ModeloBriefing | undefined => modeloSchema.safeParse(bruto).data;
