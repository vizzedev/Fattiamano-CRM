/**
 * DMC:    FTT-00-20-00-400A
 * Título: Núcleo › Layout › Estrutura do app (menu lateral em mães e filhas, recolhível, e topo)
 * BREX:   FTT-00-00-00-022A
 */
import { useEffect, useRef, useState, useSyncExternalStore, type FocusEvent, type MouseEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, LogOut, Menu, X } from 'lucide-react';
import { LogoMenu } from '@/components/ui';
import { desligarRolagemSuave, ligarRolagemSuave, voltarAoTopo } from '@/lib/rolagemSuave';
import { AreaDePagina } from '@/lib/sobDemanda';
import { ROTULO_PAPEL, areasDoPapel, sair, type Perfil } from '@/features/10-acesso';
import { maesPara, tituloDaPagina, type MaeMenu } from '../menu';
import { OpcoesTelaNoMenu } from '../../30-preferencias/components/ControlesTela';
import { MenuMaes } from './MenuMaes';
import { Sino } from '../../40-notificacoes/components/Sino';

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
        <Sino />
        <Link to="/minha-conta" title="Minha conta: dados e senha" aria-label={`Minha conta (${perfil.nome}, ${ROTULO_PAPEL[perfil.papel]})`} className="flex min-w-0 items-center gap-2 rounded-full hover:opacity-85 sm:gap-3">
          <span aria-hidden className="clay-primario flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white">{perfil.nome.slice(0, 1)}</span>
          <span className="hidden text-left leading-tight sm:block">
            <span className="block text-[11px] tracking-wide whitespace-nowrap text-texto-suave uppercase">{ROTULO_PAPEL[perfil.papel]}</span>
            <span className="block max-w-[14rem] truncate text-sm font-medium">{perfil.nome}</span>
          </span>
        </Link>
        <BotaoSair />
      </div>
    </header>
  );
}

/** Minha conta fica fora do menu: o topo dá o título dela à mão. */
function tituloDoTopo(maes: readonly MaeMenu[], caminho: string, perfil: Perfil): { readonly area: string; readonly titulo: string } {
  return caminho.startsWith('/minha-conta') ? { area: '', titulo: 'Minha conta' } : tituloDaPagina(maes, caminho, perfil);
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

/** Espera do mouse antes de abrir (passar por cima a caminho da tela não abre) e antes de fechar. */
const ESPERA_ABRIR_MS = 90;
const ESPERA_FECHAR_MS = 220;

/**
 * Menu do computador: a seta trava aberto ou recolhido. Recolhido, ele abre ao passar o mouse
 * (ou ao receber o foco pelo teclado) por cima da tela, sem empurrar o conteúdo, e fecha ao sair.
 */
function useMenuLateral(telaLarga: boolean) {
  const [travadoRecolhido, setTravado] = useState(lerRecolhido);
  const [passando, setPassando] = useState(false);
  const [animar, setAnimar] = useState(false);
  const espera = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);
  const agendar = (valor: boolean, ms: number) => {
    clearTimeout(espera.current);
    espera.current = setTimeout(() => { setAnimar(true); setPassando(valor); }, ms);
  };
  const recolhidoNaVaga = travadoRecolhido && telaLarga;
  return {
    recolhidoNaVaga,
    recolhido: recolhidoNaVaga && !passando,
    sobreposto: recolhidoNaVaga && passando,
    animar,
    alternar: () => { gravarRecolhido(!travadoRecolhido); setTravado(!travadoRecolhido); setPassando(false); setAnimar(true); },
    eventos: {
      onMouseEnter: () => { if (recolhidoNaVaga) agendar(true, ESPERA_ABRIR_MS); },
      onMouseLeave: () => { if (recolhidoNaVaga) agendar(false, ESPERA_FECHAR_MS); },
      onFocus: () => { if (recolhidoNaVaga) agendar(true, 0); },
      onBlur: (e: FocusEvent<HTMLElement>) => { if (recolhidoNaVaga && !e.currentTarget.contains(e.relatedTarget)) agendar(false, 0); },
    },
  };
}

/** Logo: onda terracota ao passar o mouse, deslize no clique; já no Início, o clique recarrega o Início. */
function LinkDoLogo({ recolhido, animar, aoClicar }: { readonly recolhido: boolean; readonly animar: boolean; readonly aoClicar: (e: MouseEvent<HTMLAnchorElement>) => void }) {
  const [onda, setOnda] = useState(0);
  const [pulso, setPulso] = useState(0);
  return (
    <Link
      to="/"
      onMouseEnter={() => { if (!recolhido) setOnda((n) => n + 1); }}
      onClick={(e) => { setPulso((n) => n + 1); aoClicar(e); }}
      aria-label="Fattiamano: ir para o Início" title="Início"
      className="-mx-1 flex h-11 cursor-pointer items-center overflow-hidden rounded-xl pr-6 pl-1 md:self-stretch md:pr-1 focus-visible:outline-2 focus-visible:outline-white/60"
    >
      <LogoMenu reduzido={recolhido} animar={animar} onda={onda} pulso={pulso} />
    </Link>
  );
}

export function Estrutura({ perfil, maes }: { readonly perfil: Perfil; readonly maes: readonly MaeMenu[] }) {
  const [menuAberto, setMenuAberto] = useState(false);
  const [recarga, setRecarga] = useState(0);
  const telaLarga = useTelaLarga();
  const menu = useMenuLateral(telaLarga);
  const consultas = useQueryClient();
  const { pathname } = useLocation();
  const visiveis = maesPara(maes, perfil, areasDoPapel(perfil.papel));
  const { area, titulo } = tituloDoTopo(visiveis, pathname, perfil);
  const { recolhido } = menu;
  const rotuloRecolher = menu.recolhidoNaVaga ? 'Manter o menu aberto' : 'Recolher o menu';
  useEffect(() => { void ligarRolagemSuave(); return desligarRolagemSuave; }, []);
  useEffect(() => { voltarAoTopo(); }, [pathname]);
  const aoClicarLogo = (e: MouseEvent<HTMLAnchorElement>) => {
    setMenuAberto(false);
    if (pathname !== '/') return;
    e.preventDefault();
    voltarAoTopo();
    void consultas.invalidateQueries();
    setRecarga((n) => n + 1);
  };
  return (
    <div className="flex altura-tela flex-col gap-0 md:flex-row md:gap-2 md:p-3">
      {/* A vaga do menu tem a largura travada pela seta; aberto pelo mouse, ele passa por cima da tela. */}
      <div className={`sticky top-0 z-30 shrink-0 transition-[width] duration-200 ease-out md:top-3 md:h-[calc(100dvh/var(--escala)-1.5rem)] md:self-start ${menu.recolhidoNaVaga ? 'md:w-20' : 'md:w-64'}`}>
      <aside
        {...menu.eventos}
        className={`lm-menu flex max-h-[100dvh] flex-col bg-menu text-white transition-[width,box-shadow] duration-200 ease-out md:absolute md:inset-y-0 md:left-0 md:max-h-none md:overflow-x-hidden md:overflow-y-auto md:rounded-[2rem] ${recolhido ? 'md:w-20' : 'md:w-64'} ${menu.sobreposto ? 'shadow-[0_24px_48px_-12px_rgb(0_0_0/0.45),inset_0_2px_4px_rgb(255_255_255/0.10),inset_0_-4px_8px_rgb(0_0_0/0.25)]' : 'shadow-[0_16px_32px_-12px_rgb(56_61_75/0.55),inset_0_2px_4px_rgb(255_255_255/0.10),inset_0_-4px_8px_rgb(0_0_0/0.25)]'}`}
      >
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 md:flex-col md:items-start md:px-5 md:pt-5 md:pb-1">
          <LinkDoLogo recolhido={recolhido} animar={menu.animar} aoClicar={aoClicarLogo} />
          <button type="button" onClick={menu.alternar} aria-pressed={!menu.recolhidoNaVaga} aria-label={rotuloRecolher} title={rotuloRecolher} className={`hidden h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/70 transition-colors hover:bg-white/20 hover:text-white md:flex ${recolhido ? 'md:self-center' : 'md:self-end'}`}>
            {menu.recolhidoNaVaga ? <ChevronRight size={14} aria-hidden /> : <ChevronLeft size={14} aria-hidden />}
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
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topo perfil={perfil} titulo={titulo} area={area} />
        <main className="min-w-0 flex-1 px-4 py-4 md:px-8">
          <AreaDePagina key={recarga}><Outlet /></AreaDePagina>
        </main>
      </div>
    </div>
  );
}
