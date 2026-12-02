/**
 * DMC:    FTT-30-00-20-400A
 * Título: Comercial › Base › Abas do comercial e aviso de protótipo
 * BREX:   FTT-00-00-00-022A
 */
import { NavLink, Outlet } from 'react-router-dom';
import type { Perfil } from '@/features/10-acesso';
import { useComercial } from '../store';

const GESTAO = new Set<Perfil['papel']>(['diretoria', 'gerente_comercial']);

export function LayoutComercial({ perfil }: { readonly perfil: Perfil }) {
  const { negocios } = useComercial();
  const pendentes = negocios.filter((n) => n.aprovacao?.situacao === 'pendente').length;
  const abas = [
    { rota: '/comercial', rotulo: 'Funil' },
    { rota: '/comercial/agenda', rotulo: 'Agenda' },
    { rota: '/comercial/clientes', rotulo: 'Clientes' },
    { rota: '/comercial/profissionais', rotulo: 'Profissionais' },
    { rota: '/comercial/projetistas', rotulo: 'Projetistas' },
    ...(GESTAO.has(perfil.papel) ? [
      { rota: '/comercial/aprovacoes', rotulo: `Aprovações${pendentes > 0 ? ` (${pendentes})` : ''}` },
      { rota: '/comercial/comissoes', rotulo: 'Comissões' },
      { rota: '/comercial/historico', rotulo: 'Histórico' },
    ] : []),
    ...(perfil.papel === 'diretoria' ? [{ rota: '/comercial/parametros', rotulo: 'Parâmetros' }] : []),
  ];
  return (
    <div className="flex flex-col gap-4">
      <p role="note" className="rounded-lg border border-petroleo/30 bg-petroleo/10 px-3 py-2 text-sm text-petroleo">
        Protótipo com dados fictícios. O que você mudar aqui volta ao normal ao recarregar a página.
      </p>
      <nav aria-label="Comercial" className="flex gap-1 overflow-x-auto border-b border-borda">
        {abas.map((a) => (
          <NavLink key={a.rota} to={a.rota} end className={({ isActive }) => `border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap ${isActive ? 'border-primaria text-primaria' : 'border-transparent text-texto-suave hover:text-texto'}`}>
            {a.rotulo}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
