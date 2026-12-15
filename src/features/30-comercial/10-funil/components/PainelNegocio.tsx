/**
 * DMC:    FTT-30-10-65-400A
 * Título: Comercial › Funil › Painel lateral do negócio, aberto de dentro do workspace da etapa
 * BREX:   FTT-00-00-00-022A
 *
 * O mesmo negócio da tela completa (resumo, próxima ação, histórico), sem sair do workspace.
 * Tem endereço próprio: recarregar ou mandar o link mantém o painel aberto. Entra e sai deslizando
 * com embalo: ao fechar, a animação de saída termina antes de a rota mudar.
 */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ExternalLink, X } from 'lucide-react';
import { agoraNaLoja } from '@/lib/formato';
import { pode, type Perfil } from '@/features/10-acesso';
import { codigoDoNegocio } from '../../00-base/funis';
import { acaoPrincipal } from '../../00-base/proxima-acao';
import { ROTULO_ETAPA, type Cliente, type Negocio } from '../../00-base/schemas';
import { clienteDe, useComercial } from '../../00-base/store';
import { SoLeitura } from '../../00-base/components/SoLeitura';
import { Historico } from '../../20-negocio/components/Historico';
import { ResumoLateral } from '../../20-negocio/components/ResumoLateral';
import { Destaques } from '../../20-negocio/components/Destaques';
import { BotaoAcao } from './BotaoAcao';
import { SeletorStatus } from './SeletorStatus';
import { useAlteraNegocio } from '../../00-base/edicao';

/** Esc fecha o painel, a menos que um diálogo ou campo esteja em uso. */
const SAIDA_MS = 340;

/** Fecha com a animação de saída e só então troca a rota (sem animação, troca na hora). */
function useSaida(sair: () => void) {
  const [saindo, setSaindo] = useState(false);
  const atual = useRef(sair);
  useEffect(() => { atual.current = sair; });
  useEffect(() => {
    if (!saindo) return undefined;
    const t = setTimeout(() => atual.current(), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 150 : SAIDA_MS);
    return () => clearTimeout(t);
  }, [saindo]);
  return { saindo, fechar: () => setSaindo(true) };
}

function useEscFecha(fechar: () => void): void {
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      const alvo = e.target instanceof HTMLElement ? e.target : null;
      if (e.key !== 'Escape' || document.querySelector('dialog[open]') || alvo?.closest('input, select, textarea')) return;
      fechar();
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [fechar]);
}

interface PropsConteudo {
  readonly negocio: Negocio;
  readonly cliente: Cliente | undefined;
  readonly nome: string;
  readonly perfil: Perfil;
}

function Conteudo({ negocio, cliente, nome, perfil }: PropsConteudo) {
  const { pathname, search } = useLocation();
  const acao = negocio.situacao === 'aberto' ? acaoPrincipal(negocio, agoraNaLoja()) : null;
  const altera = useAlteraNegocio();
  return (
    <SoLeitura editar={pode(perfil, 'funil', true) && altera(negocio)}>
      <div className="flex flex-wrap items-center gap-2">
        <SeletorStatus negocio={negocio} nomeCliente={nome} autor={perfil.nome} />
        <Link to={`/comercial/negocios/${negocio.id}`} state={{ de: `${pathname}${search}` }} className="ml-auto flex items-center gap-1 text-sm text-primaria hover:underline">Abrir negócio completo <ExternalLink size={13} aria-hidden /></Link>
      </div>
      {acao ? <div className="[&>button]:mt-0"><BotaoAcao negocio={negocio} acao={acao} nomeCliente={nome} autor={perfil.nome} /></div> : null}
      <Destaques negocio={negocio} colunas={2} />
      <ResumoLateral negocio={negocio} cliente={cliente} autor={perfil.nome} />
      <Historico negocio={negocio} autor={perfil.nome} />
    </SoLeitura>
  );
}

export function PainelNegocio({ perfil }: { readonly perfil: Perfil }) {
  const { etapa, id } = useParams();
  const { search } = useLocation();
  const navegar = useNavigate();
  const { negocios, clientes } = useComercial();
  const caixa = useRef<HTMLElement>(null);
  const { saindo, fechar } = useSaida(() => void navegar(`/comercial/etapa/${etapa ?? ''}${search}`));
  useEscFecha(fechar);
  useEffect(() => { caixa.current?.focus(); }, [id]);
  const negocio = negocios.find((n) => n.id === id);
  const cliente = negocio ? clienteDe(clientes, negocio.clienteId) : undefined;
  const nome = cliente?.nome ?? negocio?.titulo ?? 'Negócio';

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end">
      <button type="button" aria-label="Fechar o painel" onClick={fechar} data-saindo={saindo || undefined} className="painel-fundo absolute inset-0 cursor-default bg-chumbo/30" />
      <aside ref={caixa} tabIndex={-1} role="dialog" aria-modal="true" aria-label={nome} data-lenis-prevent data-saindo={saindo || undefined} className="painel-lateral relative flex h-full w-[min(34rem,100vw)] flex-col gap-5 overflow-y-auto overscroll-contain bg-fundo p-4 outline-none sm:p-6">
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {negocio ? <p className="font-mono text-[11px] text-texto-suave">{codigoDoNegocio(negocio)} · {ROTULO_ETAPA[negocio.etapa]}</p> : null}
            <h2 className="mt-1 truncate text-2xl leading-tight font-semibold tracking-[-0.02em]">{nome}</h2>
          </div>
          <button type="button" aria-label="Fechar" onClick={fechar} className="rounded-full p-1.5 text-texto-suave hover:bg-borda/60"><X size={18} aria-hidden /></button>
        </header>
        {negocio ? <Conteudo negocio={negocio} cliente={cliente} nome={nome} perfil={perfil} /> : <p className="text-sm text-texto-suave">Este negócio não está entre os que seu perfil vê, ou ainda está carregando.</p>}
      </aside>
    </div>,
    document.body,
  );
}
