/**
 * DMC:    FTT-30-00-10-340A
 * Título: Comercial › Base › Bloquear e desbloquear o card (motivo, previsão e próxima ação)
 * BREX:   FTT-00-00-00-022A
 */
import type { MotivoBloqueio } from './schemas';
import { alterarNegocio, hoje, novaAtividade } from './store';

export interface DadosBloqueio {
  readonly motivo: MotivoBloqueio;
  readonly previsao: string;
  readonly proximaAcao: string;
}

const formatar = (iso: string): string => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** Bloqueia o card; o alerta de parado fica suspenso até a previsão. */
export function bloquear(id: string, d: DadosBloqueio, autor: string): void {
  if (d.previsao < hoje()) throw new RangeError('A previsão não pode estar no passado.');
  const texto = `Card bloqueado: ${d.motivo}, previsão ${formatar(d.previsao)}${d.proximaAcao ? `. Próxima ação: ${d.proximaAcao}` : ''}.`;
  alterarNegocio(id, (n) => ({ ...n, bloqueio: { ...d, desde: hoje() }, atividades: [novaAtividade(texto, autor), ...n.atividades] }));
}

/** Tira o bloqueio; a contagem de parado recomeça hoje. */
export function desbloquear(id: string, autor: string): void {
  alterarNegocio(id, (n) => ({ ...n, bloqueio: undefined, etapaDesde: hoje(), atividades: [novaAtividade('Card desbloqueado.', autor), ...n.atividades] }));
}
