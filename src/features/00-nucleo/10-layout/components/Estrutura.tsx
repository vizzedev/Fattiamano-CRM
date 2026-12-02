/**
 * DMC:    FTT-00-20-00-400A
 * Título: Núcleo › Layout › Estrutura do app (menu lateral recolhível e topo)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, LogOut } from 'lucide-react';
import { ROTULO_PAPEL, areasDoPapel, sair, type Perfil } from '@/features/10-acesso';
import { abasPara, pertence, secaoAtiva, visivelPara, type SecaoMenu } from '../menu';

const CHAVE_RECOLHIDO = 'ftt-menu-recolhido';

function lerRecolhido(): boolean {
  try { return localStorage.getItem(CHAVE_RECOLHIDO) === 'sim'; } catch { return false; }
}

function gravarRecolhido(v: boolean): void {
  try { localStorage.setItem(CHAVE_RECOLHIDO, v ? 'sim' : 'nao'); } catch { /* sem armazenamento: só não lembra */ }
}

function ItemSecao({ s, ativo, recolhido }: { readonly s: SecaoMenu; readonly ativo: boolean; readonly recolhido: boolean }) {
  const Icone = s.icone;
  return (
    <NavLink
      to={s.rota}
      title={recolhido ? s.rotulo : undefined}
      aria-current={ativo ? 'page' : undefined}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 whitespace-nowrap transition-colors ${ativo ? 'bg-primaria text-white shadow-sm' : 'text-texto hover:bg-borda/50'}`}
    >
      <Icone size={20} aria-hidden className="shrink-0" />
      {recolhido ? <span className="sr-only">{s.rotulo}</span> : (
        <span className="flex min-w-0 flex-col">
          <span className="text-sm font-medium">{s.rotulo}</span>
          <span className={`truncate text-[11px] ${ativo ? 'text-white/85' : 'text-texto-suave'}`}>{s.subtitulo}</span>
        </span>
      )}
    </NavLink>
  );
}

function Menu({ secoes, caminho, recolhido }: { readonly secoes: readonly SecaoMenu[]; readonly caminho: string; readonly recolhido: boolean }) {
  return (
    <nav aria-label="Menu principal" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible">
      {!recolhido ? <p className="hidden px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wider text-texto-suave uppercase md:block">Navegação principal</p> : null}
      {secoes.map((s) => (
        <div key={s.rota} className="md:contents">
          {s.grupo && !recolhido ? <p className="hidden px-3 pt-4 pb-1 text-[11px] font-semibold tracking-wider text-texto-suave uppercase md:block">{s.grupo}</p> : null}
          <ItemSecao s={s} ativo={pertence(s, caminho)} recolhido={recolhido} />
        </div>
      ))}
    </nav>
  );
}

export function Estrutura({ perfil, secoes }: { readonly perfil: Perfil; readonly secoes: readonly SecaoMenu[] }) {
  const [recolhido, setRecolhido] = useState(lerRecolhido);
  const { pathname } = useLocation();
  const itens = secoes.filter(visivelPara(perfil.papel, areasDoPapel(perfil.papel)));
  const atual = secaoAtiva(itens, pathname);
  const aba = abasPara(atual, perfil.papel).find((a) => pathname === a.rota || pathname.startsWith(`${a.rota}/`));
  const alternar = () => { gravarRecolhido(!recolhido); setRecolhido(!recolhido); };
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className={`flex shrink-0 flex-col border-b border-borda bg-superficie md:border-r md:border-b-0 ${recolhido ? 'md:w-20' : 'md:w-64'}`}>
        <div className="flex items-center justify-between gap-2 px-5 py-5">
          {recolhido ? <img src="/marca/simbolo.png" alt="Fattiamano" className="h-9 w-9" /> : <img src="/marca/logo-terracota.png" alt="Fattiamano" className="w-36" />}
          <button type="button" onClick={alternar} aria-label={recolhido ? 'Expandir menu' : 'Recolher menu'} className="hidden rounded-md border border-borda p-1 text-texto-suave hover:text-texto md:block">
            {recolhido ? <ChevronRight size={14} aria-hidden /> : <ChevronLeft size={14} aria-hidden />}
          </button>
        </div>
        <Menu secoes={itens} caminho={pathname} recolhido={recolhido} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-borda bg-superficie px-6 py-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-wider text-primaria uppercase">Fattiamano Mobília CRM</p>
            <p className="truncate text-lg font-semibold">{atual?.rotulo ?? 'Início'}{aba && aba.rota !== atual?.rota ? ` • ${aba.rotulo}` : ''}</p>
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
        <main className="flex-1 px-4 py-6 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
