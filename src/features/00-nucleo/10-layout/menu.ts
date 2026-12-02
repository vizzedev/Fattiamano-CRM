/**
 * DMC:    FTT-00-20-10-200A
 * Título: Núcleo › Layout › Seções do menu lateral e seção ativa
 * BREX:   FTT-00-00-00-022A
 *
 * Menu no padrão do app da equipe: cada seção tem nome, subtítulo e, quando precisa, abas.
 */
import type { LucideIcon } from 'lucide-react';
import type { Area, Papel } from '@/features/10-acesso';

export interface AbaMenu {
  readonly rota: string;
  readonly rotulo: string;
  /** Sem lista, todos os perfis da área veem a aba. */
  readonly papeis?: readonly Papel[];
}

export interface SecaoMenu {
  readonly area: Area | null;
  readonly rota: string;
  readonly rotulo: string;
  readonly subtitulo: string;
  readonly icone: LucideIcon;
  /** Outras rotas que pertencem à seção (a própria rota vale só exata). */
  readonly prefixos?: readonly string[];
  readonly papeis?: readonly Papel[];
  readonly abas?: readonly AbaMenu[];
  /** Começa um grupo novo no menu (ex.: "Outras áreas"). */
  readonly grupo?: string;
}

const dentro = (caminho: string, prefixo: string): boolean => caminho === prefixo || caminho.startsWith(`${prefixo}/`);

/** A seção pertence ao caminho pela rota exata, por um prefixo ou por uma aba. */
export function pertence(s: SecaoMenu, caminho: string): boolean {
  if (caminho === s.rota) return true;
  return (s.prefixos ?? []).some((p) => dentro(caminho, p)) || (s.abas ?? []).some((a) => dentro(caminho, a.rota));
}

export function secaoAtiva(secoes: readonly SecaoMenu[], caminho: string): SecaoMenu | undefined {
  return secoes.find((s) => pertence(s, caminho));
}

export function visivelPara(papel: Papel, permitidas: readonly Area[]) {
  return (s: SecaoMenu): boolean => (s.area === null || permitidas.includes(s.area)) && (s.papeis === undefined || s.papeis.includes(papel));
}

export function abasPara(s: SecaoMenu | undefined, papel: Papel): readonly AbaMenu[] {
  return (s?.abas ?? []).filter((a) => a.papeis === undefined || a.papeis.includes(papel));
}
