/**
 * DMC:    FTT-00-50-00-300A
 * Título: Núcleo › Avisos do sino › Leitura e marcação dos avisos pessoais no Supabase
 * BREX:   FTT-00-00-00-022A
 *
 * Avisos pessoais (migração 17): convite para um negócio e "quem entrou em qual negócio". Cada um lê só os
 * seus (RLS); marcar como lido vai pela função marcar_notificacoes_lidas. Sem a tabela, o sino fica vazio.
 */
import { z } from 'zod';
import { lerConfig } from '@/lib/config';
import { supabase } from '@/lib/supabase';

const linha = z.object({ id: z.string(), texto: z.string(), link: z.string(), lida: z.boolean(), created_at: z.string() });
export type Notificacao = z.infer<typeof linha>;

const LIMITE = 20;
const emPrototipo = (): boolean => lerConfig().ambiente === 'prototipo';

/** No protótipo, um aviso de exemplo que some ao recarregar. */
let exemplos: Notificacao[] = [
  { id: 'ex-1', texto: 'Diretoria convidou você para o negócio "Apartamento Aurora" como projetista.', link: '/comercial/negocios/n1', lida: false, created_at: '2026-12-15T12:00:00Z' },
];

export async function carregarNotificacoes(): Promise<Notificacao[]> {
  if (emPrototipo()) return exemplos;
  const r = await supabase.from('notificacoes').select('id, texto, link, lida, created_at').order('created_at', { ascending: false }).limit(LIMITE);
  if (r.error) return [];
  const lista = z.array(linha).safeParse(r.data);
  return lista.success ? lista.data : [];
}

export async function marcarLidas(ids: readonly string[]): Promise<void> {
  if (ids.length === 0) return;
  if (emPrototipo()) {
    exemplos = exemplos.map((n) => (ids.includes(n.id) ? { ...n, lida: true } : n));
    return;
  }
  const { error } = await supabase.rpc('marcar_notificacoes_lidas', { p_ids: [...ids] });
  if (error) throw new Error(`Não foi possível marcar os avisos como lidos: ${error.message}`);
}

/** "há 5 min", "há 2 h", "ontem", "12/12". */
export function quando(iso: string, agora: Date = new Date()): string {
  const min = Math.max(0, Math.round((agora.getTime() - new Date(iso).getTime()) / 60_000));
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  if (h < 48) return 'ontem';
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}
