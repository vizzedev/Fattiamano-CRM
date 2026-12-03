/**
 * DMC:    FTT-00-20-10-200A
 * Título: Núcleo › Layout › Menu em mães e filhas (área, seções da área e abas)
 * BREX:   FTT-00-00-00-022A
 *
 * Três níveis: a mãe é a área (Comercial até o fechamento, Pós-venda, Financeiro, Configurações);
 * as filhas são as seções da área; cada seção pode ter abas.
 */
import type { LucideIcon } from 'lucide-react';
import { pode, type Area, type Papel, type QuemAcessa } from '@/features/10-acesso';

export interface AbaMenu {
  readonly rota: string;
  readonly rotulo: string;
  /** Sem lista, todos os perfis da área veem a aba. */
  readonly papeis?: readonly Papel[];
  /** Recurso da matriz de permissões: a aba aparece só para quem pode ver. */
  readonly recurso?: string;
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
  /** Recurso da matriz de permissões: a seção aparece só para quem pode ver. */
  readonly recurso?: string;
  readonly abas?: readonly AbaMenu[];
  /** Título de páginas internas da seção (ex.: a mesa de um negócio), pelo padrão do caminho. */
  readonly subpaginas?: readonly SubpaginaMenu[];
}

export interface SubpaginaMenu {
  readonly padrao: RegExp;
  readonly titulo: string;
}

export interface MaeMenu {
  readonly id: string;
  readonly rotulo: string;
  readonly subtitulo: string;
  readonly icone: LucideIcon;
  readonly filhas: readonly SecaoMenu[];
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

/** Lista de papéis (se houver) e matriz de permissões (se a seção ou aba tiver recurso). */
function liberado(item: { readonly papeis?: readonly Papel[]; readonly recurso?: string }, quem: QuemAcessa): boolean {
  return (item.papeis === undefined || item.papeis.includes(quem.papel)) && (item.recurso === undefined || pode(quem, item.recurso));
}

export function visivelPara(quem: QuemAcessa, permitidas: readonly Area[]) {
  return (s: SecaoMenu): boolean => (s.area === null || permitidas.includes(s.area)) && liberado(s, quem);
}

export function abasPara(s: SecaoMenu | undefined, quem: QuemAcessa): readonly AbaMenu[] {
  return (s?.abas ?? []).filter((a) => liberado(a, quem));
}

/** Filhas que o perfil vê; uma mãe sem filhas visíveis some do menu. */
export function filhasPara(m: MaeMenu, quem: QuemAcessa, permitidas: readonly Area[]): readonly SecaoMenu[] {
  return m.filhas.filter(visivelPara(quem, permitidas));
}

export function maesPara(maes: readonly MaeMenu[], quem: QuemAcessa, permitidas: readonly Area[]): readonly MaeMenu[] {
  return maes.map((m) => ({ ...m, filhas: filhasPara(m, quem, permitidas) })).filter((m) => m.filhas.length > 0);
}

export function maeAtiva(maes: readonly MaeMenu[], caminho: string): MaeMenu | undefined {
  return maes.find((m) => m.filhas.some((f) => pertence(f, caminho)));
}

/** Título em destaque: a página interna, a aba (se não for a primeira) ou a própria seção. */
function tituloDaSecao(atual: SecaoMenu, caminho: string, quem: QuemAcessa): string {
  const interna = (atual.subpaginas ?? []).find((sp) => sp.padrao.test(caminho));
  if (interna) return interna.titulo;
  const aba = abasPara(atual, quem).find((a) => dentro(caminho, a.rota));
  return aba && aba.rota !== atual.rota ? aba.rotulo : atual.rotulo;
}

/** Caminho pequeno do topo ("Comercial › Agenda") e título grande (aba ou página interna). */
export function tituloDaPagina(maes: readonly MaeMenu[], caminho: string, quem: QuemAcessa): { readonly area: string; readonly titulo: string } {
  const mae = maeAtiva(maes, caminho);
  const atual = secaoAtiva(mae?.filhas ?? [], caminho);
  if (!mae || !atual) return { area: '', titulo: 'Início' };
  const titulo = tituloDaSecao(atual, caminho, quem);
  const trilha = [mae.filhas.length > 1 ? mae.rotulo : '', titulo !== atual.rotulo ? atual.rotulo : ''].filter(Boolean);
  return { area: trilha.join(' › '), titulo };
}
