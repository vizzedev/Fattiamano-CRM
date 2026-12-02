/**
 * DMC:    FTT-30-00-20-400A
 * Título: Comercial › Base › Abas da seção atual e aviso de protótipo
 * BREX:   FTT-00-00-00-022A
 */
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { abasPara, secaoAtiva } from '@/features/00-nucleo';
import type { Perfil } from '@/features/10-acesso';
import { SECOES_COMERCIAL } from '../../menu';
import { useComercial } from '../store';

export function LayoutComercial({ perfil }: { readonly perfil: Perfil }) {
  const { negocios } = useComercial();
  const { pathname } = useLocation();
  const pendentes = negocios.filter((n) => n.aprovacao?.situacao === 'pendente').length;
  const abas = abasPara(secaoAtiva(SECOES_COMERCIAL, pathname), perfil.papel);
  return (
    <div className="flex flex-col gap-4">
      <p role="note" className="rounded-lg border border-petroleo/30 bg-petroleo/10 px-3 py-2 text-sm text-petroleo">
        Protótipo com dados fictícios. O que você mudar aqui volta ao normal ao recarregar a página.
      </p>
      {abas.length > 1 ? (
        <nav aria-label="Abas da seção" className="flex gap-1 overflow-x-auto rounded-xl bg-borda/35 p-1">
          {abas.map((a) => (
            <NavLink key={a.rota} to={a.rota} end className={({ isActive }) => `rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap ${isActive ? 'bg-primaria text-white' : 'text-texto-suave hover:text-texto'}`}>
              {a.rotulo}{a.rota === '/comercial/aprovacoes' && pendentes > 0 ? ` (${pendentes})` : ''}
            </NavLink>
          ))}
        </nav>
      ) : null}
      <Outlet />
    </div>
  );
}
