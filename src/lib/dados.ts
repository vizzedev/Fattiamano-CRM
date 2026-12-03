/**
 * DMC:    FTT-00-00-50-300A
 * Título: Núcleo › Dados › Camada interna de leitura paginada do Supabase (colunas explícitas, páginas e medição)
 * BREX:   FTT-00-00-00-022A
 *
 * Toda leitura de lista passa por aqui:
 * - lerTodas: lê a tabela inteira em páginas. O Supabase entrega no máximo 1000 linhas por pedido
 *   (PGRST_DB_MAX_ROWS); sem paginar, o que passa disso some sem aviso.
 * - lerPagina: uma página por vez, com total e busca, para listas que crescem sem fim (histórico).
 * O RLS do banco continua decidindo o que cada perfil lê.
 */
import { z } from 'zod';
import { supabase } from './supabase';

export class ErroDados extends Error {}

/** Tamanho de página pedido ao banco (o teto padrão do Supabase). */
export const TAMANHO_PAGINA_BANCO = 1000;
/** P10-02: laço com limite. 200 páginas de 1000 = 200 mil linhas por tabela. */
const MAX_PAGINAS = 200;

export interface Ordem {
  readonly coluna: string;
  readonly crescente: boolean;
}

type SchemaLinha = z.ZodObject<z.core.$ZodShape>;

/**
 * Colunas explícitas a partir do schema da linha. Se alguma coluna é opcional (pode ainda não
 * existir no banco, antes de uma migração), pede '*' para a leitura não falhar.
 */
export function colunasDe(schema: SchemaLinha): string {
  const campos = Object.entries(schema.shape);
  if (campos.some(([, campo]) => z.safeParse(campo, undefined).success)) return '*';
  return campos.map(([nome]) => nome).join(',');
}

/** Termo de busca seguro para o filtro do PostgREST (vírgula, parênteses e curingas têm significado lá). */
export function termoSeguro(termo: string): string {
  return termo.replace(/[,()*%\\:"']/g, ' ').trim().slice(0, 80);
}

interface Pedido {
  readonly tabela: string;
  readonly colunas: string;
  readonly ordem?: Ordem | undefined;
  readonly busca?: { readonly colunas: readonly string[]; readonly termo: string } | undefined;
  readonly igual?: { readonly coluna: string; readonly valor: string } | undefined;
}

function consulta(p: Pedido, contar: boolean) {
  let q = supabase.from(p.tabela).select(p.colunas, contar ? { count: 'exact' } : undefined);
  const termo = p.busca ? termoSeguro(p.busca.termo) : '';
  if (p.busca && termo !== '') q = q.or(p.busca.colunas.map((c) => `${c}.ilike.*${termo}*`).join(','));
  if (p.igual) q = q.eq(p.igual.coluna, p.igual.valor);
  if (p.ordem) q = q.order(p.ordem.coluna, { ascending: p.ordem.crescente });
  // Desempate pelo id: sem ele, páginas seguidas podem repetir ou pular linhas com o mesmo valor de ordem.
  return q.order('id', { ascending: true });
}

async function faixa(p: Pedido, de: number, ate: number, contar: boolean): Promise<{ linhas: unknown[]; total: number | null }> {
  const r = await consulta(p, contar).range(de, ate);
  if (r.error) throw new ErroDados(`Não foi possível ler ${p.tabela}: ${r.error.message}`);
  const linhas: unknown = r.data;
  return { linhas: Array.isArray(linhas) ? linhas : [], total: r.count };
}

/** Marca o tempo de uma leitura no painel de desempenho do navegador (DevTools › Performance). */
export async function medir<T>(nome: string, tarefa: () => Promise<T>): Promise<T> {
  const inicio = performance.now();
  try {
    return await tarefa();
  } finally {
    performance.measure(`ftt:${nome}`, { start: inicio, end: performance.now() });
  }
}

export interface OpcoesLeitura<T extends SchemaLinha> {
  readonly tabela: string;
  readonly schema: T;
  readonly ordem?: Ordem;
  /** Lê no máximo esta quantidade (opcional). */
  readonly limite?: number;
}

/**
 * Lê a tabela inteira em páginas. A primeira página traz o total; as demais vão em paralelo,
 * no tamanho que o servidor realmente entregou (funciona mesmo se o teto do banco for menor que 1000).
 */
export async function lerTodas<T extends SchemaLinha>(o: OpcoesLeitura<T>): Promise<z.infer<T>[]> {
  const pedido: Pedido = { tabela: o.tabela, colunas: colunasDe(o.schema), ordem: o.ordem };
  const teto = o.limite ?? Number.POSITIVE_INFINITY;
  const primeira = await faixa(pedido, 0, Math.min(TAMANHO_PAGINA_BANCO, teto) - 1, true);
  const total = Math.min(primeira.total ?? primeira.linhas.length, teto);
  const passo = primeira.linhas.length;
  const faltam = passo === 0 ? 0 : Math.min(Math.ceil((total - passo) / passo), MAX_PAGINAS);
  const resto = await Promise.all(
    Array.from({ length: Math.max(faltam, 0) }, (_, i) => {
      const de = (i + 1) * passo;
      return faixa(pedido, de, Math.min(de + passo, total) - 1, false);
    }),
  );
  const todas = [primeira, ...resto].flatMap((p) => p.linhas);
  return z.array(o.schema).parse(todas);
}

export interface Pagina<T> {
  readonly linhas: readonly T[];
  readonly total: number;
  readonly pagina: number;
  readonly temMais: boolean;
}

export interface OpcoesPagina<T extends SchemaLinha> extends OpcoesLeitura<T> {
  readonly pagina: number;
  readonly tamanho: number;
  readonly busca?: { readonly colunas: readonly string[]; readonly termo: string };
  /** Só as linhas com coluna = valor (ex.: atividades de um negócio). */
  readonly igual?: { readonly coluna: string; readonly valor: string };
}

/** Uma página (começa em 0), com o total de linhas que atendem à busca. */
export async function lerPagina<T extends SchemaLinha>(o: OpcoesPagina<T>): Promise<Pagina<z.infer<T>>> {
  const pedido: Pedido = { tabela: o.tabela, colunas: colunasDe(o.schema), ordem: o.ordem, busca: o.busca, igual: o.igual };
  const de = o.pagina * o.tamanho;
  const r = await faixa(pedido, de, de + o.tamanho - 1, true);
  const linhas = z.array(o.schema).parse(r.linhas);
  const total = r.total ?? de + linhas.length;
  return { linhas, total, pagina: o.pagina, temMais: de + linhas.length < total };
}

/** Agrupa filhos pelo id do pai em uma passada (em vez de filtrar a lista inteira para cada pai). */
export function agruparPor<T, K>(lista: readonly T[], chave: (x: T) => K): ReadonlyMap<K, T[]> {
  const grupos = new Map<K, T[]>();
  for (const x of lista) {
    const k = chave(x);
    const grupo = grupos.get(k);
    if (grupo) grupo.push(x);
    else grupos.set(k, [x]);
  }
  return grupos;
}
