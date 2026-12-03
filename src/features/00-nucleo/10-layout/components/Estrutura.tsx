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
    <header className="flex items-center justify-between gap-4 border-b border-borda bg-superficie px-6 py-3">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-wider text-primaria uppercase">Fattiamano Mobília CRM{area ? ` › ${area}` : ''}</p>
        <p className="truncate text-lg font-semibold">{titulo}</p>
      </div>
      <div className="flex items-center gap-3 rounded-xl border border-borda px-3 py-1.5">
        <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-full bg-primaria text-sm font-semibold text-white">{perfil.nome.slice(0, 1)}</span>
        <span className="text-left leading-tight">
          <span className="block text-[11px] tracking-wide text-texto-suave uppercase">{ROTULO_PAPEL[perfil.papel]}</span>
          <span className="block text-sm font-medium">{perfil.nome}</span>
        </span>
        <button type="button" onClick={() => void sair()} aria-label="Sair do sistema" title="Sair" className="rounded-md p-1 text-texto-suave hover:text-texto"><LogOut size={16} aria-hidden /></button>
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
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className={`relative z-20 flex shrink-0 flex-col border-b border-borda bg-superficie md:border-r md:border-b-0 ${recolhido ? 'md:w-20' : 'md:w-64'}`}>
        <div className="flex items-center justify-between gap-2 px-5 py-5">
          {recolhido ? <img src="/marca/simbolo.png" alt="Fattiamano" className="h-9 w-9" /> : <img src="/marca/logo-terracota.png" alt="Fattiamano" className="w-36" />}
          <button type="button" onClick={alternar} aria-label={recolhido ? 'Expandir menu' : 'Recolher menu'} className="hidden rounded-md border border-borda p-1 text-texto-suave hover:text-texto md:block">
            {recolhido ? <ChevronRight size={14} aria-hidden /> : <ChevronLeft size={14} aria-hidden />}
          </button>
        </div>
        <MenuMaes maes={visiveis} caminho={pathname} recolhido={recolhido} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topo perfil={perfil} titulo={titulo} area={area} />
        <main className="flex-1 px-4 py-6 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
