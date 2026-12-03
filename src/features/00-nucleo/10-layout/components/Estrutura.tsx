/**
 * DMC:    FTT-00-20-00-400A
 * Título: Núcleo › Layout › Estrutura do app (menu lateral em mães e filhas, recolhível, e topo)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, LogOut } from 'lucide-react';
import { ROTULO_PAPEL, areasDoPapel, sair, type Perfil } from '@/features/10-acesso';
import { maesPara, tituloDaPagina, type MaeMenu } from '../menu';
import { MenuMaes } from './MenuMaes';

const CHAVE_RECOLHIDO = 'ftt-menu-recolhido';

function lerRecolhido(): boolean {
  try { return localStorage.getItem(CHAVE_RECOLHIDO) === 'sim'; } catch { return false; }
}

function gravarRecolhido(v: boolean): void {
  try { localStorage.setItem(CHAVE_RECOLHIDO, v ? 'sim' : 'nao'); } catch { /* sem armazenamento: só não lembra */ }
}

function Topo({ perfil, titulo, area }: { readonly perfil: Perfil; readonly titulo: string; readonly area: string }) {
  return (
    <header className="flex items-center justify-between gap-4 px-4 pt-5 pb-2 md:px-8">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-wider text-primaria uppercase">Fattiamano Mobília CRM{area ? ` › ${area}` : ''}</p>
        <p className="truncate text-2xl font-bold tracking-tight">{titulo}</p>
      </div>
      <div className="clay flex items-center gap-3 rounded-full py-1.5 pr-3 pl-1.5">
        <span aria-hidden className="clay-primario flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold text-white">{perfil.nome.slice(0, 1)}</span>
        <span className="text-left leading-tight">
          <span className="block text-[11px] tracking-wide text-texto-suave uppercase">{ROTULO_PAPEL[perfil.papel]}</span>
          <span className="block text-sm font-medium">{perfil.nome}</span>
        </span>
        <button type="button" onClick={() => void sair()} aria-label="Sair do sistema" title="Sair" className="rounded-full p-1.5 text-texto-suave hover:bg-primaria-suave hover:text-primaria"><LogOut size={16} aria-hidden /></button>
      </div>
    </header>
  );
}

export function Estrutura({ perfil, maes }: { readonly perfil: Perfil; readonly maes: readonly MaeMenu[] }) {
  const [recolhido, setRecolhido] = useState(lerRecolhido);
  const { pathname } = useLocation();
  const visiveis = maesPara(maes, perfil.papel, areasDoPapel(perfil.papel));
  const { area, titulo } = tituloDaPagina(visiveis, pathname, perfil.papel);
  const alternar = () => { gravarRecolhido(!recolhido); setRecolhido(!recolhido); };
  return (
    <div className="flex altura-tela flex-col gap-0 md:flex-row md:gap-2 md:p-3">
      <aside className={`relative z-20 flex shrink-0 flex-col bg-menu text-white shadow-[0_16px_32px_-12px_rgb(56_61_75/0.55),inset_0_2px_4px_rgb(255_255_255/0.10),inset_0_-4px_8px_rgb(0_0_0/0.25)] transition-[width] duration-300 md:sticky md:top-3 md:max-h-[calc(100dvh/var(--escala)-1.5rem)] md:overflow-y-auto md:rounded-[2rem] ${recolhido ? 'md:w-20' : 'md:w-64'}`}>
        <div className="flex items-center justify-between gap-2 px-5 py-5">
          {recolhido ? <img src="/marca/simbolo.png" alt="Fattiamano" className="h-9 w-9" /> : <img src="/marca/logo-branco.png" alt="Fattiamano" className="w-36" />}
          <button type="button" onClick={alternar} aria-label={recolhido ? 'Expandir menu' : 'Recolher menu'} className="hidden rounded-full bg-white/10 p-1.5 text-white/70 hover:bg-white/20 hover:text-white md:block">
            {recolhido ? <ChevronRight size={14} aria-hidden /> : <ChevronLeft size={14} aria-hidden />}
          </button>
        </div>
        <MenuMaes maes={visiveis} caminho={pathname} recolhido={recolhido} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topo perfil={perfil} titulo={titulo} area={area} />
        <main className="flex-1 px-4 py-4 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
