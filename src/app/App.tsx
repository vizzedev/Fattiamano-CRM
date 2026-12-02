/**
 * DMC:    FTT-00-30-10-400A
 * Título: Núcleo › App › Rotas e controle de sessão
 * BREX:   FTT-00-00-00-022A
 */
import { Navigate, Route, Routes } from 'react-router-dom';
import { Home, Settings, Truck, Wallet } from 'lucide-react';
import { Estrutura, PaginaEmConstrucao, PaginaInicio, type SecaoMenu } from '@/features/00-nucleo';
import { TelaLogin, podeAcessarArea, sair, useSessao, type Area, type Perfil } from '@/features/10-acesso';
import { Botao } from '@/components/ui';
import { RotasComercial, SECOES_COMERCIAL } from '@/features/30-comercial';

const SECOES: readonly SecaoMenu[] = [
  { area: null, rota: '/', rotulo: 'Início', subtitulo: 'Resumo do dia', icone: Home },
  ...SECOES_COMERCIAL,
  { area: 'pos_venda', rota: '/pos-venda', rotulo: 'Pós-venda', subtitulo: 'Próximo ciclo', icone: Truck, grupo: 'Outras áreas' },
  { area: 'financeiro', rota: '/financeiro', rotulo: 'Financeiro', subtitulo: 'Próximo ciclo', icone: Wallet },
  { area: 'administracao', rota: '/administracao', rotulo: 'Administração', subtitulo: 'Usuários e acessos', icone: Settings },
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
      <Route element={<Estrutura perfil={perfil} secoes={SECOES} />}>
        <Route index element={<PaginaInicio perfil={perfil} />} />
        <Route path="comercial/*" element={<Protegida perfil={perfil} area="comercial"><RotasComercial perfil={perfil} /></Protegida>} />
        <Route path="pos-venda" element={<Protegida perfil={perfil} area="pos_venda"><PaginaEmConstrucao titulo="Pós-venda" ciclo={2} /></Protegida>} />
        <Route path="financeiro" element={<Protegida perfil={perfil} area="financeiro"><PaginaEmConstrucao titulo="Financeiro" ciclo={3} /></Protegida>} />
        <Route path="administracao" element={<Protegida perfil={perfil} area="administracao"><PaginaEmConstrucao titulo="Administração" ciclo={1} /></Protegida>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
