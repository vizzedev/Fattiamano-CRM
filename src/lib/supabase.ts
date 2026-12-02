/**
 * DMC:    FTT-00-00-10-300A
 * Título: Núcleo › Configuração › Cliente Supabase
 * BREX:   FTT-00-00-00-022A
 */
import { createClient } from '@supabase/supabase-js';
import { lerConfig } from './config';

const config = lerConfig();

/** true quando o Supabase ainda não foi configurado neste ambiente. */
export const supabaseSemConfig = config.supabaseUrl === '' || config.supabaseAnonKey === '';

export const supabase = createClient(
  supabaseSemConfig ? 'http://localhost:54321' : config.supabaseUrl,
  supabaseSemConfig ? 'sem-chave' : config.supabaseAnonKey,
  { auth: { persistSession: true, autoRefreshToken: true } },
);
