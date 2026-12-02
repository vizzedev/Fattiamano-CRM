/**
 * DMC:    FTT-00-20-00-400A
 * Título: Núcleo › Layout › Estrutura do app (menu lateral e topo)
 * BREX:   FTT-00-00-00-022A
 */
import { NavLink, Outlet } from 'react-router-dom';
import { Briefcase, Home, LogOut, Settings, Truck, Wallet, type LucideIcon } from 'lucide-react';
import { Botao } from '@/components/ui';
import { ROTULO_PAPEL, areasDoPapel, sair, type Area, type Perfil } from '@/features/10-acesso';

interface ItemMenu {
  readonly area: Area | null;
  readonly rota: string;
  readonly rotulo: string;
  readonly icone: LucideIcon;
}

export const MENU: readonly ItemMenu[] = [
  { area: null, rota: '/', rotulo: 'Início', icone: Home },
  { area: 'comercial', rota: '/comercial', rotulo: 'Comercial', icone: Briefcase },
  { area: 'pos_venda', rota: '/pos-venda', rotulo: 'Pós-venda', icone: Truck },
  { area: 'financeiro', rota: '/financeiro', rotulo: 'Financeiro', icone: Wallet },
  { area: 'administracao', rota: '/administracao', rotulo: 'Administração', icone: Settings },
];

export function Estrutura({ perfil }: { readonly perfil: Perfil }) {
  const permitidas = areasDoPapel(perfil.papel);
  const itens = MENU.filter((item) => item.area === null || permitidas.includes(item.area));
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="flex shrink-0 flex-col bg-chumbo text-white md:w-60">
        <div className="flex items-center gap-3 px-5 py-5">
          <img src="/marca/logo-branco.png" alt="Fattiamano" className="w-36" />
        </div>
        <nav aria-label="Menu principal" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible">
          {itens.map(({ rota, rotulo, icone: Icone }) => (
            <NavLink
              key={rota}
              to={rota}
              end={rota === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm whitespace-nowrap transition-colors ${isActive ? 'bg-primaria text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'}`
              }
            >
              <Icone size={18} aria-hidden />
              {rotulo}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-end gap-4 border-b border-borda bg-superficie px-6 py-3">
          <div className="text-right">
            <p className="text-sm font-medium">{perfil.nome}</p>
            <p className="text-xs text-texto-suave">{ROTULO_PAPEL[perfil.papel]}</p>
          </div>
          <Botao variante="fantasma" onClick={() => void sair()} aria-label="Sair do sistema">
            <LogOut size={16} aria-hidden /> Sair
          </Botao>
        </header>
        <main className="flex-1 px-4 py-6 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
