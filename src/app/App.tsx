/**
 * DMC:    FTT-00-30-10-400A
 * Título: Núcleo › App › Rotas e controle de sessão
 * BREX:   FTT-00-00-00-022A
 */
import { Navigate, Route, Routes } from 'react-router-dom';
import { Briefcase, Filter, Home, Settings, ShieldCheck, Truck, Wallet } from 'lucide-react';
import { Estrutura, PaginaEmConstrucao, PaginaInicio, type MaeMenu } from '@/features/00-nucleo';
import { TelaLogin, podeAcessarArea, sair, useSessao, type Area, type Perfil } from '@/features/10-acesso';
import { Botao } from '@/components/ui';
import { FILHAS_COMERCIAL, FILHAS_CONFIG_COMERCIAL, RotasComercial } from '@/features/30-comercial';

/** Mães do menu: as três fases do negócio (até o fechamento, pós-venda, financeiro) e as configurações. */
const MAES: readonly MaeMenu[] = [
  { id: 'inicio', rotulo: 'Início', subtitulo: 'Resumo do dia', icone: Home, filhas: [{ area: null, rota: '/', rotulo: 'Início', subtitulo: 'Resumo do dia', icone: Home }] },
  { id: 'comercial', rotulo: 'Comercial', subtitulo: 'Até o fechamento', icone: Briefcase, filhas: FILHAS_COMERCIAL },
  {
    id: 'pos-venda', rotulo: 'Pós-venda', subtitulo: 'Obra, fábrica e montagem', icone: Truck,
    filhas: [{ area: 'pos_venda', rota: '/pos-venda', rotulo: 'Funil do pós-venda', subtitulo: 'Próximo ciclo', icone: Filter }],
  },
  {
    id: 'financeiro', rotulo: 'Financeiro', subtitulo: 'Recebimentos e pagamentos', icone: Wallet,
    filhas: [{ area: 'financeiro', rota: '/financeiro', rotulo: 'Funil financeiro', subtitulo: 'Próximo ciclo', icone: Filter }],
  },
  {
    id: 'configuracoes', rotulo: 'Configurações', subtitulo: 'Parâmetros, regras e acessos', icone: Settings,
    filhas: [...FILHAS_CONFIG_COMERCIAL, { area: 'administracao', rota: '/administracao', rotulo: 'Usuários e acessos', subtitulo: 'Logins e perfis', icone: ShieldCheck }],
  },
];

function Protegida({ perfil, area, children }: { readonly perfil: Perfil; readonly area: Area; readonly children: React.ReactNode }) {
  if (!podeAcessarArea(perfil.papel, area)) {
    return (
      <section className="mx-auto max-w-3xl rounded-xl border border-borda bg-superficie p-6">
        <h1 className="text-lg font-semibold">Sem permissão</h1>
        <p className="mt-1 text-sm text-texto-suave">Seu perfil não acessa esta área. Se precisar, fale com a diretoria.</p>
      </section>
    );
  }
  return <>{children}</>;
}

function Carregando() {
  return (
    <div className="flex min-h-dvh items-center justify-center" role="status" aria-label="Carregando">
      <img src="/marca/simbolo.png" alt="" className="h-12 w-12 animate-pulse" />
    </div>
  );
}

export function App() {
  const sessao = useSessao();
  if (sessao.isPending) return <Carregando />;
  if (sessao.isError) {
    return (
      <main className="flex min-h-dvh items-center justify-center px-4">
        <div className="max-w-sm rounded-xl border border-borda bg-superficie p-6">
          <h1 className="text-lg font-semibold">Não foi possível abrir o sistema</h1>
          <p className="mt-2 text-sm text-texto-suave">{sessao.error.message}</p>
          <Botao className="mt-4" variante="secundario" onClick={() => void sair()}>
            Voltar ao login
          </Botao>
        </div>
      </main>
    );
  }
  const perfil = sessao.data;
  if (!perfil) return <TelaLogin />;

  return (
    <Routes>
      <Route element={<Estrutura perfil={perfil} maes={MAES} />}>
        <Route index element={<PaginaInicio perfil={perfil} />} />
        <Route path="comercial/*" element={<Protegida perfil={perfil} area="comercial"><RotasComercial perfil={perfil} /></Protegida>} />
        <Route path="pos-venda" element={<Protegida perfil={perfil} area="pos_venda"><PaginaEmConstrucao titulo="Funil do pós-venda" ciclo={2} /></Protegida>} />
        <Route path="financeiro" element={<Protegida perfil={perfil} area="financeiro"><PaginaEmConstrucao titulo="Funil financeiro" ciclo={3} /></Protegida>} />
        <Route path="administracao" element={<Protegida perfil={perfil} area="administracao"><PaginaEmConstrucao titulo="Usuários e acessos" ciclo={1} /></Protegida>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
