/**
 * DMC:    FTT-00-20-00-400A
 * Título: Núcleo › Layout › Estrutura do app (menu lateral em mães e filhas, recolhível, e topo)
 * BREX:   FTT-00-00-00-022A
 */
import { useState, useSyncExternalStore } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, LogOut, Menu, X } from 'lucide-react';
import { LogoMenu } from '@/components/ui';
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

/** Tela de computador (md do Tailwind). Abaixo disso o menu vira uma barra no topo que abre e fecha. */
const TELA_LARGA = '(min-width: 48rem)';

function assinarTela(avisar: () => void): () => void {
  const consulta = window.matchMedia(TELA_LARGA);
  consulta.addEventListener('change', avisar);
  return () => consulta.removeEventListener('change', avisar);
}

function useTelaLarga(): boolean {
  return useSyncExternalStore(assinarTela, () => window.matchMedia(TELA_LARGA).matches, () => true);
}

export function Estrutura({ perfil, maes }: { readonly perfil: Perfil; readonly maes: readonly MaeMenu[] }) {
  const [escolhaRecolhido, setRecolhido] = useState(lerRecolhido);
  const [animar, setAnimar] = useState(false);
  const [menuAberto, setMenuAberto] = useState(false);
  const telaLarga = useTelaLarga();
  const { pathname } = useLocation();
  const visiveis = maesPara(maes, perfil.papel, areasDoPapel(perfil.papel));
  const { area, titulo } = tituloDaPagina(visiveis, pathname, perfil.papel);
  // No celular o menu nunca fica recolhido em ícones: ele inteiro abre e fecha pelo botão.
  const recolhido = escolhaRecolhido && telaLarga;
  const alternar = () => { gravarRecolhido(!escolhaRecolhido); setRecolhido(!escolhaRecolhido); setAnimar(true); };
  const rotuloRecolher = recolhido ? 'Expandir menu' : 'Recolher menu';
  return (
    <div className="flex altura-tela flex-col gap-0 md:flex-row md:gap-2 md:p-3">
      <aside
        style={{ transitionDelay: recolhido ? '105ms' : '0ms' }}
        className={`lm-menu sticky top-0 z-30 flex max-h-[100dvh] shrink-0 flex-col bg-menu text-white shadow-[0_16px_32px_-12px_rgb(56_61_75/0.55),inset_0_2px_4px_rgb(255_255_255/0.10),inset_0_-4px_8px_rgb(0_0_0/0.25)] transition-[width] duration-[400ms] ease-[cubic-bezier(0.55,0,0.2,1)] md:top-3 md:z-20 md:max-h-[calc(100dvh/var(--escala)-1.5rem)] md:overflow-x-hidden md:overflow-y-auto md:rounded-[2rem] ${recolhido ? 'md:w-20' : 'md:w-64'}`}
      >
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 md:flex-col md:items-start md:px-5 md:pt-5 md:pb-1">
          <Link to="/" onClick={() => setMenuAberto(false)} aria-label="Fattiamano: ir para o Início" title="Início" className="-mx-1 flex h-11 items-center overflow-hidden rounded-xl pr-6 pl-1 md:self-stretch md:pr-1 focus-visible:outline-2 focus-visible:outline-white/60">
            <LogoMenu reduzido={recolhido} animar={animar} />
          </Link>
          <button type="button" onClick={alternar} aria-label={rotuloRecolher} title={rotuloRecolher} className={`hidden h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/70 transition-colors hover:bg-white/20 hover:text-white md:flex ${recolhido ? 'md:self-center' : 'md:self-end'}`}>
            {recolhido ? <ChevronRight size={14} aria-hidden /> : <ChevronLeft size={14} aria-hidden />}
          </button>
          <button type="button" onClick={() => setMenuAberto(!menuAberto)} aria-expanded={menuAberto} aria-controls="menu-principal" aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white md:hidden">
            {menuAberto ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
          </button>
        </div>
        <div
          id="menu-principal"
          onClick={(e) => { if (e.target instanceof Element && e.target.closest('a')) setMenuAberto(false); }}
          className={`${menuAberto ? 'block' : 'hidden'} min-h-0 overflow-y-auto border-t border-white/10 md:block md:overflow-visible md:border-0`}
        >
          <MenuMaes maes={visiveis} caminho={pathname} recolhido={recolhido} />
        </div>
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
