/**
 * DMC:    FTT-30-00-60-200A
 * Título: Comercial › Base › Funis do pipeline, SLA e automação de cada etapa, recuar e avançar
 * BREX:   FTT-00-00-00-022A
 *
 * Seletor de funil, SLA na coluna e botões Recuar/Avançar no padrão do app da equipe,
 * mantendo as 9 etapas com status aprovadas.
 */
import { etapasDoTipo, podeMoverPara } from './logic';
import { ETAPAS_PLANEJADOS, type Etapa, type Negocio } from './schemas';

export const FUNIS = ['planejados', 'soltos', 'nutricao', 'todos'] as const;
export type Funil = (typeof FUNIS)[number];

export const ROTULO_FUNIL: Readonly<Record<Funil, string>> = {
  planejados: 'Comercial (planejados)',
  soltos: 'Móveis soltos',
  nutricao: 'Nutrição',
  todos: 'Todos os funis',
};

/** SLA de cada etapa, com os prazos do app da equipe. */
export const SLA_ETAPA: Readonly<Record<Etapa, string>> = {
  lead: 'Até 1 dia útil',
  visita: 'Na data marcada',
  briefing: 'Na data marcada',
  projeto: 'Até 15 dias',
  apresentacao: 'No dia agendado',
  ajustes: 'Aprox. 7 dias',
  negociacao: 'Até 7 dias',
  contrato: 'No mesmo dia',
  nutricao: 'Na data de retomada',
};

/** O que o sistema faz sozinho em cada etapa (as regras que já existem). */
export const AUTOMACAO_ETAPA: Partial<Readonly<Record<Etapa, string>>> = {
  visita: 'Gera o evento no Google Agenda',
  briefing: 'Ao concluir, abre o projeto com prazo de 15 dias',
  projeto: 'Avisa quando passa do prazo',
  apresentacao: 'Gera o evento no Google Agenda',
  negociacao: 'Desconto acima da alçada pede aprovação',
  contrato: 'Só entra pela emissão do contrato',
  nutricao: 'Avisa na data de retomar',
};

export function etapasDoFunil(funil: Funil): readonly Etapa[] {
  if (funil === 'nutricao') return ['nutricao'];
  return funil === 'soltos' ? etapasDoTipo('soltos') : ETAPAS_PLANEJADOS;
}

export function doFunil(n: Negocio, funil: Funil): boolean {
  if (n.situacao === 'perdido') return false;
  if (funil === 'nutricao') return n.etapa === 'nutricao';
  return funil === 'todos' || n.tipo === funil;
}

export type Direcao = 'recuar' | 'avancar';

/** Etapa vizinha no funil do negócio, se a mudança for permitida. */
export function etapaVizinha(n: Negocio, direcao: Direcao): Etapa | null {
  const etapas: readonly Etapa[] = etapasDoTipo(n.tipo).filter((e) => e !== 'nutricao');
  const i = etapas.indexOf(n.etapa);
  if (i < 0) return null;
  const destino = etapas.at(direcao === 'avancar' ? i + 1 : i - 1);
  if (destino === undefined || (direcao === 'recuar' && i === 0)) return null;
  return podeMoverPara(n, destino).ok ? destino : null;
}

/** Código curto do negócio, para achar na tabela e no card. */
export function codigoDoNegocio(n: Negocio): string {
  if (n.contrato) return n.contrato.numero;
  // Ids do banco são UUID: os 6 primeiros caracteres bastam para achar o negócio e cabem no cartão.
  const curto = n.id.length > 8 ? n.id.replace(/-/g, '').slice(0, 6).toUpperCase() : n.id.replace(/\D/g, '').padStart(3, '0');
  return `FAT-${curto}`;
}
