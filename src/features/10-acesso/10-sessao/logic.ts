/**
 * DMC:    FTT-10-10-00-200A
 * Título: Identidade e acesso › Sessão › Regras de permissão e alçada
 * BREX:   FTT-00-00-00-022A
 */
import type { Area, Papel } from './schemas';

const AREAS_POR_PAPEL: Readonly<Record<Papel, readonly Area[]>> = {
  diretoria: ['comercial', 'pos_venda', 'financeiro', 'administracao'],
  gerente_comercial: ['comercial', 'pos_venda'],
  vendedor: ['comercial'],
  projetista: ['comercial', 'pos_venda'],
  gerente_projetos: ['comercial', 'pos_venda'],
  supervisao_tecnica: ['comercial', 'pos_venda'],
  financeiro: ['financeiro', 'pos_venda'],
  coordenacao_pos_venda: ['pos_venda'],
  montador: ['pos_venda'],
};

export function podeAcessarArea(papel: Papel, area: Area): boolean {
  return AREAS_POR_PAPEL[papel].includes(area);
}

export function areasDoPapel(papel: Papel): readonly Area[] {
  return AREAS_POR_PAPEL[papel];
}

/** Quem pode aprovar um desconto (regra do protótipo v7). */
export type NivelAlcada = 'vendedor' | 'gerente_comercial' | 'diretoria';

export interface LimitesAlcada {
  readonly vendedorPct: number;
  readonly gerentePct: number;
}

export const LIMITES_PADRAO: LimitesAlcada = { vendedorPct: 5, gerentePct: 15 };

export function alcadaNecessaria(descontoPct: number, limites: LimitesAlcada = LIMITES_PADRAO): NivelAlcada {
  if (!Number.isFinite(descontoPct) || descontoPct < 0 || descontoPct > 100) {
    throw new RangeError(`Desconto fora da faixa 0–100: ${descontoPct}`);
  }
  if (limites.vendedorPct < 0 || limites.gerentePct < limites.vendedorPct) {
    throw new RangeError('Limites de alçada inválidos: o do gerente deve ser maior ou igual ao do vendedor.');
  }
  if (descontoPct <= limites.vendedorPct) return 'vendedor';
  if (descontoPct <= limites.gerentePct) return 'gerente_comercial';
  return 'diretoria';
}

const PESO_ALCADA: Readonly<Record<Papel, number>> = {
  diretoria: 3,
  gerente_comercial: 2,
  vendedor: 1,
  projetista: 0,
  gerente_projetos: 0,
  supervisao_tecnica: 0,
  financeiro: 0,
  coordenacao_pos_venda: 0,
  montador: 0,
};

export function papelAprovaDesconto(papel: Papel, descontoPct: number, limites?: LimitesAlcada): boolean {
  const nivel = alcadaNecessaria(descontoPct, limites);
  return PESO_ALCADA[papel] >= PESO_ALCADA[nivel];
}
