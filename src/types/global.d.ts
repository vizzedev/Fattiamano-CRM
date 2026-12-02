/**
 * DMC:    FTT-00-00-00-100A
 * Título: Núcleo › Tipos globais
 * BREX:   FTT-00-00-00-022A
 */
interface FttConfig {
  readonly supabaseUrl: string;
  readonly supabaseAnonKey: string;
  readonly ambiente: string;
}

interface Window {
  readonly __FTT_CONFIG__?: FttConfig;
}
