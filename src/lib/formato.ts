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

/** Fuso da loja (Campo Grande/MS): horários do sistema seguem o relógio da loja, não o do computador. */
export const FUSO_LOJA = 'America/Campo_Grande';

const partesLoja = new Intl.DateTimeFormat('en-CA', {
  timeZone: FUSO_LOJA, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

/** Instante no horário da loja, como 'AAAA-MM-DDTHH:mm'. */
export function horarioDaLoja(instante: Date = new Date()): string {
  const p = Object.fromEntries(partesLoja.formatToParts(instante).map((x) => [x.type, x.value]));
  return `${p['year'] ?? ''}-${p['month'] ?? ''}-${p['day'] ?? ''}T${p['hour'] ?? ''}:${p['minute'] ?? ''}`;
}

/**
 * "Agora" para as contas de dia do funil: o relógio da loja escrito como ISO.
 * Assim o dia de hoje é o dia em Campo Grande, mesmo à noite (quando em UTC já é amanhã).
 */
export function agoraNaLoja(): string {
  return `${horarioDaLoja()}:00.000Z`;
}

/** Carimbo ISO (UTC) → "03/12/2026 às 11:16" no horário da loja. */
export function dataHora(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const h = horarioDaLoja(d);
  return `${data(h)} às ${h.slice(11, 16)}`;
}
