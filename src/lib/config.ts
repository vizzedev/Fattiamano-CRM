/**
 * DMC:    FTT-00-00-10-200A
 * Título: Núcleo › Configuração › Leitura da configuração pública
 * BREX:   FTT-00-00-00-022A
 */
export interface ConfigPublica {
  readonly supabaseUrl: string;
  readonly supabaseAnonKey: string;
  readonly ambiente: string;
}

/** Produção: /config.js gerado pelo servidor. Desenvolvimento: variáveis VITE_. */
export function lerConfig(): ConfigPublica {
  const daJanela = typeof window === 'undefined' ? undefined : window.__FTT_CONFIG__;
  if (daJanela && daJanela.supabaseUrl !== '') return daJanela;
  return {
    supabaseUrl: String(import.meta.env['VITE_SUPABASE_URL'] ?? ''),
    supabaseAnonKey: String(import.meta.env['VITE_SUPABASE_ANON_KEY'] ?? ''),
    ambiente: 'desenvolvimento',
  };
}
