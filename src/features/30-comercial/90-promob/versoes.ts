/**
 * DMC:    FTT-30-90-00-260A
 * Título: Comercial › Promob › Versões apresentadas (R0, R1…): foto, regra da versão em aberto e leitura do banco
 * BREX:   FTT-00-00-00-022A
 *
 * versaoProjeto conta as versões abertas (1 = R0). A versão em aberto só avança quando a atual
 * já foi apresentada ao cliente; importar de novo antes disso continua na mesma versão.
 */
import { z } from 'zod';
import { MATERIAIS, type CorDePlanejados } from './cores';

export interface AmbienteDaVersao {
  readonly nome: string;
  readonly custoFabrica: number;
  readonly cor: string;
  readonly puxador: string;
  readonly ferragem: string;
  readonly observacao: string;
}

export type SituacaoDaVersao = 'apresentada' | 'substituida';

export const ROTULO_SITUACAO_VERSAO: Readonly<Record<SituacaoDaVersao, string>> = { apresentada: 'Apresentada', substituida: 'Substituída' };

export interface VersaoApresentada {
  /** O mesmo número de versaoProjeto: 1 = R0. */
  readonly versao: number;
  readonly situacao: SituacaoDaVersao;
  readonly em: string; // ISO
  readonly por: string;
  /** Valor negociado na hora da apresentação. */
  readonly total: number;
  readonly descontoPct: number;
  readonly ambientes: readonly AmbienteDaVersao[];
}

interface ComVersoes {
  readonly versaoProjeto: number;
  readonly versoes?: readonly VersaoApresentada[] | undefined;
}

export function versaoAtualApresentada(n: ComVersoes): VersaoApresentada | undefined {
  return (n.versoes ?? []).find((v) => v.versao === n.versaoProjeto);
}

/** Número da versão depois de uma importação: abre a próxima só se a atual já foi apresentada (ou se não há nenhuma). */
export function versaoDepoisDeImportar(n: ComVersoes): number {
  return n.versaoProjeto === 0 || versaoAtualApresentada(n) ? n.versaoProjeto + 1 : n.versaoProjeto;
}

/** Foto da versão atual: as apresentadas antes viram substituídas; apresentar de novo a mesma troca a foto. */
export function apresentar(versoes: readonly VersaoApresentada[], nova: VersaoApresentada): VersaoApresentada[] {
  const outras = versoes.filter((v) => v.versao !== nova.versao).map((v) => (v.situacao === 'apresentada' ? { ...v, situacao: 'substituida' as const } : v));
  return [...outras, nova];
}

const texto = z.string().max(2000);
const ambienteSchema = z.object({ nome: texto, custoFabrica: z.number(), cor: texto, puxador: texto, ferragem: texto, observacao: texto });
const versaoSchema = z.object({
  versao: z.number().int().min(1), situacao: z.enum(['apresentada', 'substituida']), em: z.string(), por: z.string(),
  total: z.number(), descontoPct: z.number(), ambientes: z.array(ambienteSchema).max(60),
});
const versoesSchema = z.array(versaoSchema).max(200);

export const versoesDaLinha = (bruto: unknown): VersaoApresentada[] | undefined => versoesSchema.safeParse(bruto).data;

const corSchema = z.object({
  codigo: z.string(), nome: z.string(), material: z.enum(MATERIAIS), fabricante: z.string(), hex: z.string(), ativa: z.boolean(),
});
export const coresDaLinha = (bruto: unknown): CorDePlanejados[] | undefined => z.array(corSchema).max(500).safeParse(bruto).data;
