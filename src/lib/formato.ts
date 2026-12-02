/**
 * DMC:    FTT-00-00-20-200A
 * Título: Núcleo › Formatação › Moeda, número e data no padrão brasileiro
 * BREX:   FTT-00-00-00-022A
 */
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const moedaCurta = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

export const brl = (v: number): string => moeda.format(v);
export const brlCurto = (v: number): string => moedaCurta.format(v);
export const num = (v: number): string => numero.format(v);

/** "2026-12-02" ou ISO completo → "02/12/2026". */
export function data(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split('-');
  return a && m && d ? `${d}/${m}/${a}` : iso;
}

export function dataRelativa(iso: string, hoje = new Date()): string {
  const alvo = Date.parse(iso.slice(0, 10));
  const base = Date.parse(hoje.toISOString().slice(0, 10));
  const dias = Math.round((alvo - base) / 86_400_000);
  if (dias === 0) return 'hoje';
  if (dias === 1) return 'amanhã';
  if (dias === -1) return 'ontem';
  return dias > 0 ? `em ${dias} dias` : `há ${-dias} dias`;
}
