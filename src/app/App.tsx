/**
 * DMC:    FTT-00-30-10-400A
 * Título: Núcleo › App › Rotas e controle de sessão
 * BREX:   FTT-00-00-00-022A
 */
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Briefcase, Settings, ShieldCheck, Truck, Wallet } from 'lucide-react';
import { Estrutura, PaginaInicio, type MaeMenu } from '@/features/00-nucleo';
import { TelaLogin, TelaMinhaConta, TelaTrocarSenha, TelaUsuarios, podeAcessarArea, sair, useSessao, type Area, type Perfil } from '@/features/10-acesso';
import { Botao } from '@/components/ui';
import { FILHAS_COMERCIAL, FILHAS_CONFIG_COMERCIAL, RotasComercial } from '@/features/30-comercial';
import { FILHAS_OPERACAO, RotasOperacao } from '@/features/40-operacao';
import { FILHAS_FINANCEIRO, RotasFinanceiro } from '@/features/50-financeiro';

/** Endereços antigos (/pos-venda/...) levam ao mesmo lugar na Operação, com filtros. */
function AntigoPosVenda() {
  const { pathname, search } = useLocation();
  return <Navigate to={`${pathname.replace(/^\/pos-venda/, '/operacao')}${search}`} replace />;
}

/** Mães do menu: as três fases do negócio (até o fechamento, operação, financeiro) e as configurações. */
const MAES: readonly MaeMenu[] = [
  { id: 'comercial', rotulo: 'Comercial', subtitulo: 'Até o fechamento', icone: Briefcase, filhas: FILHAS_COMERCIAL },
  {
    id: 'operacao', rotulo: 'Operação', subtitulo: 'Obra, fábrica e montagem', icone: Truck,
    filhas: FILHAS_OPERACAO,
  },
  {
    id: 'financeiro', rotulo: 'Financeiro', subtitulo: 'Recebimentos e pagamentos', icone: Wallet,
    filhas: FILHAS_FINANCEIRO,
  },
  {
    id: 'configuracoes', rotulo: 'Configurações', subtitulo: 'Parâmetros e acessos', icone: Settings,
    filhas: [...FILHAS_CONFIG_COMERCIAL, { area: 'administracao', rota: '/administracao', rotulo: 'Usuários e acessos', subtitulo: 'Logins e perfis', icone: ShieldCheck }],
  },
];

function Protegida({ perfil, area, children }: { readonly perfil: Perfil; readonly area: Area; readonly children: React.ReactNode }) {
  if (!podeAcessarArea(perfil.papel, area)) {
    return (
      <section className="mx-auto max-w-3xl clay rounded-3xl p-6">
        <h1 className="text-lg font-semibold">Sem permissão</h1>
        <p className="mt-1 text-sm text-texto-suave">Seu perfil não acessa esta área. Se precisar, fale com a diretoria.</p>
      </section>
    );
  }
  return <>{children}</>;
}

function Carregando() {
  return (
    <div className="flex altura-tela items-center justify-center" role="status" aria-label="Carregando">
      <img src="/marca/simbolo.png" alt="" className="h-12 w-12 animate-pulse" />
    </div>
  );
}

export function App() {
  const sessao = useSessao();
  if (sessao.isPending) return <Carregando />;
  if (sessao.isError) {
    return (
      <main className="flex altura-tela items-center justify-center px-4">
        <div className="max-w-sm clay rounded-3xl p-6">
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
  if (perfil.trocarSenha) return <TelaTrocarSenha perfil={perfil} />;

  return (
    <Routes>
      <Route element={<Estrutura perfil={perfil} maes={MAES} />}>
        <Route index element={<PaginaInicio perfil={perfil} />} />
        <Route path="comercial/*" element={<Protegida perfil={perfil} area="comercial"><RotasComercial perfil={perfil} /></Protegida>} />
        <Route path="operacao/*" element={<Protegida perfil={perfil} area="operacao"><RotasOperacao /></Protegida>} />
        <Route path="pos-venda/*" element={<AntigoPosVenda />} />
        <Route path="financeiro/*" element={<Protegida perfil={perfil} area="financeiro"><RotasFinanceiro /></Protegida>} />
        <Route path="minha-conta" element={<TelaMinhaConta perfil={perfil} />} />
        <Route path="administracao" element={<Protegida perfil={perfil} area="administracao"><TelaUsuarios perfil={perfil} /></Protegida>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
