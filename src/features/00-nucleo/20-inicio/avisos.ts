/**
 * DMC:    FTT-00-40-30-300A
 * Título: Núcleo › Início › Mural de avisos: leitura, publicação e arquivamento no Supabase
 * BREX:   FTT-00-00-00-022A
 *
 * Todos leem; diretoria e gerências publicam e arquivam (o RLS do banco garante).
 * No protótipo, os avisos são de exemplo e ficam só na memória.
 */
import { z } from 'zod';
import { pode, type QuemAcessa } from '@/features/10-acesso';
import { lerConfig } from '@/lib/config';
import { supabase } from '@/lib/supabase';

export const TONS = ['geral', 'importante', 'comemoracao'] as const;
export type TomAviso = (typeof TONS)[number];

export const ROTULO_TOM: Readonly<Record<TomAviso, string>> = { geral: 'Geral', importante: 'Importante', comemoracao: 'Comemoração' };

const linhaAviso = z.object({
  id: z.string(),
  titulo: z.string(),
  texto: z.string(),
  tom: z.enum(TONS),
  fixado: z.boolean(),
  autor: z.string(),
  created_at: z.string(),
});
export type Aviso = z.infer<typeof linhaAviso>;

export const novoAviso = z.object({
  titulo: z.string().trim().min(1, 'Escreva um título.').max(120, 'Use até 120 caracteres.'),
  texto: z.string().trim().max(1000, 'Use até 1000 caracteres.'),
  tom: z.enum(TONS),
  fixado: z.boolean(),
});
export type NovoAviso = z.infer<typeof novoAviso>;

export class ErroAviso extends Error {}

/** Publica e arquiva quem tem "editar" em avisos na matriz de permissões (o banco confere o mesmo). */
export const podePublicarAviso = (quem: QuemAcessa): boolean => pode(quem, 'avisos', true);

const LIMITE = 20;
/** Códigos do PostgREST e do Postgres para tabela que ainda não existe. */
const TABELA_AUSENTE: ReadonlySet<string> = new Set(['PGRST205', '42P01']);
const emPrototipo = (): boolean => lerConfig().ambiente === 'prototipo';

let exemplos: Aviso[] = [
  { id: 'ex-1', titulo: 'Reunião comercial na segunda, 8h', texto: 'Pauta: carteira da semana e cards bloqueados.', tom: 'importante', fixado: true, autor: 'Diretoria', created_at: '2026-12-03T11:00:00Z' },
  { id: 'ex-2', titulo: 'Bem-vindos ao novo CRM', texto: 'Qualquer dúvida, falem com a diretoria.', tom: 'comemoracao', fixado: false, autor: 'Diretoria', created_at: '2026-12-02T12:00:00Z' },
];

const ordenar = (lista: readonly Aviso[]): Aviso[] =>
  [...lista].sort((a, b) => Number(b.fixado) - Number(a.fixado) || b.created_at.localeCompare(a.created_at));

export async function carregarAvisos(): Promise<Aviso[]> {
  if (emPrototipo()) return ordenar(exemplos);
  const r = await supabase.from('avisos').select('id, titulo, texto, tom, fixado, autor, created_at').eq('ativo', true)
    .order('fixado', { ascending: false }).order('created_at', { ascending: false }).limit(LIMITE);
  if (r.error && TABELA_AUSENTE.has(r.error.code)) throw new ErroAviso('O mural de avisos ainda não foi ativado no banco.');
  if (r.error) throw new ErroAviso(`Não foi possível ler os avisos: ${r.error.message}`);
  const dados: unknown = r.data;
  return z.array(linhaAviso).parse(dados);
}

export async function publicarAviso(aviso: NovoAviso, autor: string): Promise<void> {
  if (emPrototipo()) {
    exemplos = [{ ...aviso, id: crypto.randomUUID(), autor, created_at: new Date().toISOString() }, ...exemplos];
    return;
  }
  const { error } = await supabase.from('avisos').insert({ ...aviso });
  if (error) throw new ErroAviso(`Não foi possível publicar: ${error.message}`);
}

export async function arquivarAviso(id: string): Promise<void> {
  if (emPrototipo()) {
    exemplos = exemplos.filter((a) => a.id !== id);
    return;
  }
  const { error } = await supabase.from('avisos').update({ ativo: false }).eq('id', id);
  if (error) throw new ErroAviso(`Não foi possível arquivar: ${error.message}`);
}
