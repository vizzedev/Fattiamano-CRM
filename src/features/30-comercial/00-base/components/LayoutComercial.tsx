/**
 * DMC:    FTT-30-00-20-400A
 * Título: Comercial › Base › Abas da seção atual, ligação com o banco e avisos de dados
 * BREX:   FTT-00-00-00-022A
 */
import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { abasPara, secaoAtiva } from '@/features/00-nucleo';
import type { Perfil } from '@/features/10-acesso';
import { lerConfig } from '@/lib/config';
import { AreaDePagina } from '@/lib/sobDemanda';
import { SECOES_COMERCIAL } from '../../menu';
import { iniciarSincronia, limparErro, pararSincronia, useSincronia } from '../banco/sincronia';
import { useComercial } from '../store';
import { ProvedorEdicao } from '../edicao';

/** Com APP_AMBIENTE=prototipo o comercial roda só com os dados de exemplo. */
const SO_EXEMPLO = lerConfig().ambiente === 'prototipo';

function AvisoDados() {
  const s = useSincronia();
  if (s.carregando) return <p role="status" className="clay-campo rounded-xl px-3 py-2 text-sm text-texto-suave">Carregando os dados do comercial…</p>;
  if (s.erro) {
    return (
      <p role="alert" className="flex items-start justify-between gap-3 rounded-lg border border-erro/40 bg-erro/10 px-3 py-2 text-sm text-erro">
        {s.erro}<button type="button" onClick={limparErro} className="font-semibold underline">Fechar</button>
      </p>
    );
  }
  if (s.modo === 'exemplo') {
    return <p role="note" className="rounded-lg border border-petroleo/30 bg-petroleo/10 px-3 py-2 text-sm text-petroleo">Protótipo com dados fictícios. O que você mudar aqui volta ao normal ao recarregar a página.</p>;
  }
  // Fora do fluxo da página: aparecer e sumir não empurra nada.
  return (
    <p role="status" aria-live="polite" className={`clay pointer-events-none fixed bottom-4 left-1/2 z-40 -translate-x-1/2 rounded-full px-3 py-1 text-xs text-texto-suave transition-opacity duration-200 ${s.gravando ? 'opacity-100' : 'opacity-0'}`}>
      {s.gravando ? 'Gravando…' : ''}
    </p>
  );
}

export function LayoutComercial({ perfil }: { readonly perfil: Perfil }) {
  const { negocios } = useComercial();
  const { pathname } = useLocation();
  const decide = perfil.papel === 'diretoria' || perfil.papel === 'gerente_comercial';
  const pendentes = negocios.filter((n) => n.aprovacao?.situacao === 'pendente' && (decide || n.aprovacao.pedidoPor === perfil.nome)).length;
  const abas = abasPara(secaoAtiva(SECOES_COMERCIAL, pathname), perfil);
  useEffect(() => {
    if (SO_EXEMPLO) return undefined;
    void iniciarSincronia();
    return pararSincronia;
  }, [perfil.id]);
  return (
    <ProvedorEdicao perfil={perfil}>
    <div className="flex flex-col gap-4">
      <AvisoDados />
      {abas.length > 1 ? (
        <nav aria-label="Abas da seção" className="deslizar-x clay-afundado flex max-w-full gap-1 self-start overflow-x-auto rounded-full p-1.5">
          {abas.map((a) => (
            <NavLink key={a.rota} to={a.rota} end className={({ isActive }) => `rounded-full px-4 py-1.5 text-sm font-medium whitespace-nowrap transition-all duration-200 ${isActive ? 'clay-primario text-white' : 'text-texto-suave hover:bg-superficie/80 hover:text-texto'}`}>
              {a.rotulo}{a.rota === '/comercial/aprovacoes' && pendentes > 0 ? ` (${pendentes})` : ''}
            </NavLink>
          ))}
        </nav>
      ) : null}
      <AreaDePagina><Outlet /></AreaDePagina>
    </div>
    </ProvedorEdicao>
  );
}
