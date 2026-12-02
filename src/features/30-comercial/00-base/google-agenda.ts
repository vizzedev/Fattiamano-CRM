/**
 * DMC:    FTT-30-00-40-200A
 * Título: Comercial › Base › Datas da agenda e link "Adicionar ao Google Agenda"
 * BREX:   FTT-00-00-00-022A
 */
import type { Compromisso } from './schemas';

export const FUSO_LOJA = 'America/Campo_Grande';

/** 'AAAA-MM-DDTHH:mm' + minutos → 'AAAAMMDDTHHmmss' (horário local, sem fuso). */
function carimbo(inicio: string, somarMin: number): string {
  const [d, h] = inicio.split('T');
  const [a, m, dia] = (d ?? '').split('-').map(Number);
  const [hh, mm] = (h ?? '').split(':').map(Number);
  if (a === undefined || m === undefined || dia === undefined || hh === undefined || mm === undefined) throw new RangeError('Data do compromisso inválida.');
  const t = new Date(Date.UTC(a, m - 1, dia, hh, mm + somarMin));
  return t.toISOString().replace(/[-:]/g, '').slice(0, 15);
}

/** Abre o Google Agenda com o evento já preenchido (a pessoa confirma lá). */
export function linkGoogleAgenda(c: Compromisso, titulo: string, detalhes: string): string {
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: titulo,
    dates: `${carimbo(c.inicio, 0)}/${carimbo(c.inicio, c.duracaoMin)}`,
    ctz: FUSO_LOJA,
    location: c.local,
    details: detalhes,
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

const MS_DIA = 86_400_000;
const DIAS_SEMANA = 7;

export const somarDias = (dia: string, n: number): string => new Date(Date.parse(`${dia}T12:00:00Z`) + n * MS_DIA).toISOString().slice(0, 10);

/** Segunda-feira da semana de hoje + deslocamento em semanas (AAAA-MM-DD). */
export function inicioDaSemana(hojeIso: string, semanas: number): string {
  const d = new Date(`${hojeIso.slice(0, 10)}T12:00:00Z`);
  const recuo = (d.getUTCDay() + 6) % DIAS_SEMANA;
  return new Date(d.getTime() + (semanas * DIAS_SEMANA - recuo) * MS_DIA).toISOString().slice(0, 10);
}
