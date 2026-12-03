/**
 * DMC:    FTT-10-20-00-300A
 * Título: Identidade e acesso › Permissões › Leitura e gravação da matriz no Supabase
 * BREX:   FTT-00-00-00-022A
 *
 * Se a tabela ainda não existir (migração não aplicada) ou o app estiver em protótipo, vale a matriz de partida.
 */
import { z } from 'zod';
import { lerConfig } from '@/lib/config';
import { supabase } from '@/lib/supabase';
import type { Papel } from '../10-sessao/schemas';
import { acessosPadrao, NIVEIS, PAPEIS_DA_MATRIZ, type Acessos, type Nivel } from './matriz';

const linhaSchema = z.object({ papel: z.string(), recurso: z.string(), nivel: z.enum(NIVEIS) });
const emPrototipo = (): boolean => lerConfig().ambiente === 'prototipo';

/** Matriz em memória do protótipo (some ao recarregar). */
const memoria = new Map<string, Record<string, Nivel>>();

function daMemoria(papel: Papel): Acessos {
  return memoria.get(papel) ?? acessosPadrao(papel);
}

function agrupar(linhas: readonly z.infer<typeof linhaSchema>[]): Map<string, Record<string, Nivel>> {
  const porPapel = new Map<string, Record<string, Nivel>>();
  for (const l of linhas) porPapel.set(l.papel, { ...(porPapel.get(l.papel) ?? {}), [l.recurso]: l.nivel });
  return porPapel;
}

/** O que o perfil logado vê e edita. A diretoria não precisa (pode tudo). */
export async function carregarAcessos(papel: Papel): Promise<Acessos> {
  if (papel === 'diretoria') return {};
  if (emPrototipo()) return daMemoria(papel);
  const { data, error } = await supabase.from('permissoes').select('papel, recurso, nivel').eq('papel', papel);
  if (error) return acessosPadrao(papel);
  return agrupar(z.array(linhaSchema).parse(data)).get(papel) ?? {};
}

/** Matriz inteira, para a tela da diretoria. */
export async function carregarMatriz(): Promise<ReadonlyMap<string, Acessos>> {
  if (emPrototipo()) return new Map(PAPEIS_DA_MATRIZ.map((p) => [p, daMemoria(p)]));
  const { data, error } = await supabase.from('permissoes').select('papel, recurso, nivel');
  if (error) throw new Error(`Não foi possível ler as permissões: ${error.message}`);
  const porPapel = agrupar(z.array(linhaSchema).parse(data));
  return new Map(PAPEIS_DA_MATRIZ.map((p) => [p, porPapel.get(p) ?? {}]));
}

export interface MudancaNivel {
  readonly papel: Exclude<Papel, 'diretoria'>;
  readonly recurso: string;
  readonly nivel: Nivel;
}

export async function salvarNivel({ papel, recurso, nivel }: MudancaNivel): Promise<void> {
  if (emPrototipo()) {
    memoria.set(papel, { ...daMemoria(papel), [recurso]: nivel });
    return;
  }
  const { error } = await supabase.from('permissoes').upsert({ papel, recurso, nivel }, { onConflict: 'papel,recurso' });
  if (error) throw new Error(`Não foi possível salvar a permissão: ${error.message}`);
}
