/**
 * DMC:    FTT-00-20-00-400A
 * Título: Núcleo › Layout › Estrutura do app (menu lateral em mães e filhas, recolhível, e topo)
 * BREX:   FTT-00-00-00-022A
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, LogOut, Menu, X } from 'lucide-react';
import { LogoMenu } from '@/components/ui';
import { desligarRolagemSuave, ligarRolagemSuave, voltarAoTopo } from '@/lib/rolagemSuave';
import { AreaDePagina } from '@/lib/sobDemanda';
import { ROTULO_PAPEL, areasDoPapel, sair, type Perfil } from '@/features/10-acesso';
import { maesPara, tituloDaPagina, type MaeMenu } from '../menu';
import { OpcoesTelaNoMenu } from '../../30-preferencias/components/ControlesTela';
import { MenuMaes } from './MenuMaes';

const CHAVE_RECOLHIDO = 'ftt-menu-recolhido';

function lerRecolhido(): boolean {
  try { return localStorage.getItem(CHAVE_RECOLHIDO) === 'sim'; } catch { return false; }
}

function gravarRecolhido(v: boolean): void {
  try { localStorage.setItem(CHAVE_RECOLHIDO, v ? 'sim' : 'nao'); } catch { /* sem armazenamento: só não lembra */ }
}

/** Sair pede confirmação: um clique sem querer não derruba o trabalho aberto. */
function BotaoSair() {
  const [perguntar, setPerguntar] = useState(false);
  return (
    <div className="relative" onKeyDown={(e) => { if (e.key === 'Escape') setPerguntar(false); }}>
      <button type="button" onClick={() => setPerguntar(!perguntar)} aria-expanded={perguntar} aria-label="Sair do sistema" title="Sair" className="flex h-9 w-9 items-center justify-center rounded-full text-texto-suave hover:bg-primaria-suave hover:text-primaria"><LogOut size={16} aria-hidden /></button>
      {perguntar ? (
        <>
          <button type="button" aria-hidden tabIndex={-1} onClick={() => setPerguntar(false)} className="fixed inset-0 z-40 cursor-default" />
          <div role="dialog" aria-label="Confirmar saída" className="absolute top-full right-0 z-50 mt-2 w-60 clay rounded-2xl p-3 text-sm">
            <p className="font-medium">Sair do sistema?</p>
            <p className="mt-0.5 text-xs text-texto-suave">O que não foi salvo nesta tela se perde.</p>
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" autoFocus onClick={() => setPerguntar(false)} className="rounded-full px-3 py-1.5 font-medium hover:bg-borda/60">Ficar</button>
              <button type="button" onClick={() => void sair()} className="clay-primario rounded-full px-3 py-1.5 font-semibold text-white">Sair</button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

function Topo({ perfil, titulo, area }: { readonly perfil: Perfil; readonly titulo: string; readonly area: string }) {
  return (
    <header className="flex items-center justify-between gap-3 px-4 pt-4 pb-1 md:px-8 md:pt-5 md:pb-2">
      <div className="min-w-0">
        {area ? <p className="truncate text-[11px] font-semibold tracking-wider text-primaria uppercase">{area}</p> : null}
        <p className="text-xl leading-tight font-bold tracking-tight text-balance sm:text-2xl">{titulo}</p>
      </div>
      <div className="clay flex shrink-0 items-center gap-2 rounded-full py-1.5 pr-1.5 pl-1.5 sm:gap-3 sm:pr-3">
        <span aria-hidden className="clay-primario flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white">{perfil.nome.slice(0, 1)}</span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-[11px] tracking-wide whitespace-nowrap text-texto-suave uppercase">{ROTULO_PAPEL[perfil.papel]}</span>
          <span className="block max-w-[14rem] truncate text-sm font-medium" title={perfil.nome}>{perfil.nome}</span>
        </span>
        <span className="sr-only sm:hidden">{perfil.nome}, {ROTULO_PAPEL[perfil.papel]}</span>
        <BotaoSair />
      </div>
    </header>
  );
}

/** Tela de computador (md do Tailwind, 48rem). Abaixo disso o menu vira uma barra no topo que abre e fecha. */
const LARGURA_MD = 768;

/** Largura útil do app em px de CSS, já com o zoom da escala (150% numa tela de 1440 px = 960). */
function larguraUtil(): number {
  const escala = Number(getComputedStyle(document.documentElement).getPropertyValue('--escala')) || 1;
  return window.innerWidth / escala;
}

function assinarTela(avisar: () => void): () => void {
  const escala = new MutationObserver(avisar);
  escala.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
  window.addEventListener('resize', avisar);
  return () => { escala.disconnect(); window.removeEventListener('resize', avisar); };
}

function useTelaLarga(): boolean {
  return useSyncExternalStore(assinarTela, () => larguraUtil() >= LARGURA_MD, () => true);
}

export function Estrutura({ perfil, maes }: { readonly perfil: Perfil; readonly maes: readonly MaeMenu[] }) {
  const [escolhaRecolhido, setRecolhido] = useState(lerRecolhido);
  const [animar, setAnimar] = useState(false);
  const [menuAberto, setMenuAberto] = useState(false);
  const telaLarga = useTelaLarga();
  const { pathname } = useLocation();
  const visiveis = maesPara(maes, perfil, areasDoPapel(perfil.papel));
  const { area, titulo } = tituloDaPagina(visiveis, pathname, perfil);
  // No celular o menu nunca fica recolhido em ícones: ele inteiro abre e fecha pelo botão.
  const recolhido = escolhaRecolhido && telaLarga;
  const alternar = () => { gravarRecolhido(!escolhaRecolhido); setRecolhido(!escolhaRecolhido); setAnimar(true); };
  const rotuloRecolher = recolhido ? 'Expandir menu' : 'Recolher menu';
  useEffect(() => { void ligarRolagemSuave(); return desligarRolagemSuave; }, []);
  useEffect(() => { voltarAoTopo(); }, [pathname]);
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
          <OpcoesTelaNoMenu />
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topo perfil={perfil} titulo={titulo} area={area} />
        <main className="min-w-0 flex-1 px-4 py-4 md:px-8">
          <AreaDePagina><Outlet /></AreaDePagina>
        </main>
      </div>
    </div>
  );
}
