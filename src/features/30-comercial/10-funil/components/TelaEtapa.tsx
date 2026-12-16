/**
 * DMC:    FTT-30-10-45-400A
 * Título: Comercial › Funil › Workspace da etapa (colunas por status ou tabela, painel do negócio)
 * BREX:   FTT-00-00-00-022A
 *
 * Os mesmos negócios do funil, só os da etapa aberta, espalhados pelos status dela. Mover um card
 * aqui muda o mesmo negócio que aparece no funil e na tela do negócio (não há cópia).
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Clock, UserRound, Zap } from 'lucide-react';
import { Botao } from '@/components/ui';
import { agoraNaLoja } from '@/lib/formato';
import { pode, type Perfil } from '@/features/10-acesso';
import { irPara, marcarAssinado } from '../../00-base/acoes-agenda';
import { posicionarCards } from '../../00-base/acoes-negocio';
import { ROTULO_PAPEL_ETAPA } from '../../00-base/etapas';
import { AUTOMACAO_ETAPA, doFunil, etapasDoFunil, ROTULO_FUNIL, SLA_ETAPA } from '../../00-base/funis';
import { checarMudancaDeEtapa } from '../../00-base/logic';
import { ROTULO_ETAPA, type Etapa, type Negocio, type PapelDeEtapa } from '../../00-base/schemas';
import { clienteDe, useComercial } from '../../00-base/store';
import { AvisoSoLeitura, SoLeitura } from '../../00-base/components/SoLeitura';
import { etapaDaRota, FAIXAS_DA_ETAPA, faixaDoNegocio, impedimentoDaFaixa, ordenarNaColuna, reposicionar, vizinhasNoFunil, type Faixa, passaNoFiltro } from '../logic';
import { entrarNaPagina, fecharEtapa, sairDaPagina, type Sentido } from '../transicao';
import { nomeDoCliente, useContextoFunil } from '../useContextoFunil';
import { useAteOFundo } from '../useAteOFundo';
import { useRolarQuadro } from '../useRolarQuadro';
import { naOrdemDaPrevia, QuadroArrastavel } from './Arraste';
import { colunaComPrevia, type Previa } from './PreviaDoArraste';
import { CartaoFlutuante } from './CartaoNegocio';
import { ColunaStatus } from './ColunaStatus';
import { Dialogo } from './Dialogo';
import { LinhaDeFiltros, SeletorVisao } from './FiltrosFunil';
import { FiltroPessoas } from './FiltroPessoas';
import { ParaHoje } from './ParaHoje';
import { useTrocaDeStatus } from './SeletorStatus';
import { TabelaFunil } from './TabelaFunil';
import { TrilhaEtapa } from './TrilhaEtapa';
import { avisoDeOutro, useAlteraNegocio } from '../../00-base/edicao';

/** Fora de campo, diálogo ou painel: a tecla vale para a tela. */
function teclaDaTela(e: KeyboardEvent): boolean {
  const alvo = e.target instanceof HTMLElement ? e.target : null;
  return !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && !document.querySelector('dialog[open], [role="dialog"]') && !alvo?.closest('input, select, textarea, [contenteditable="true"]');
}

/** Setas ← e → levam ao workspace anterior e ao seguinte. */
function useSetas(ir: (sentido: Sentido) => void, ativo: boolean): void {
  useEffect(() => {
    if (!ativo) return undefined;
    const aoTeclar = (e: KeyboardEvent) => {
      if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || !teclaDaTela(e)) return;
      e.preventDefault();
      ir(e.key === 'ArrowLeft' ? -1 : 1);
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [ir, ativo]);
}

function sentidoDoEstado(estado: unknown): Sentido | undefined {
  const pag: unknown = typeof estado === 'object' && estado !== null ? Reflect.get(estado, 'pag') : undefined;
  return pag === 1 || pag === -1 ? pag : undefined;
}

/** Paginação entre workspaces: a página sai para um lado, navega e a nova entra pelo outro. */
function usePaginacao(etapas: readonly Etapa[], etapa: Etapa | undefined, endereco: (e: Etapa) => string, ativo: boolean) {
  const raiz = useRef<HTMLElement>(null);
  const indo = useRef(false);
  const navegar = useNavigate();
  const local = useLocation();
  const { antes, depois } = etapa ? vizinhasNoFunil(etapas, etapa) : {};
  const ir = (sentido: Sentido) => {
    const destino = sentido === 1 ? depois : antes;
    if (!destino || indo.current) return;
    indo.current = true;
    void sairDaPagina(raiz.current, sentido).then(() => { indo.current = false; void navegar(endereco(destino), { state: { pag: sentido } }); });
  };
  useSetas(ir, ativo);
  useLayoutEffect(() => {
    const sentido = sentidoDoEstado(local.state);
    if (sentido) entrarNaPagina(raiz.current, sentido);
  }, [local.key, local.state]);
  return { raiz, antes, depois, ir };
}

/** Esc volta ao funil quando nada mais está aberto (diálogo, painel, campo em edição). */
function useEscVolta(voltar: () => void, ativo: boolean): void {
  useEffect(() => {
    if (!ativo) return undefined;
    const aoTeclar = (e: KeyboardEvent) => {
      const alvo = e.target instanceof HTMLElement ? e.target : null;
      if (e.key !== 'Escape' || document.querySelector('dialog[open]') || alvo?.closest('input, select, textarea')) return;
      voltar();
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [voltar, ativo]);
}

function ConfirmarAssinatura({ negocio, nome, autor, aoFechar }: { readonly negocio: Negocio; readonly nome: string; readonly autor: string; readonly aoFechar: () => void }) {
  return (
    <Dialogo titulo="Marcar o contrato como assinado?" aoFechar={aoFechar}>
      <p className="text-sm">O contrato de <strong>{nome}</strong> passa a constar como assinado hoje e o negócio fica como ganho.</p>
      <div className="flex justify-end gap-2">
        <Botao variante="secundario" onClick={aoFechar}>Cancelar</Botao>
        <Botao onClick={() => { marcarAssinado(negocio.id, autor); aoFechar(); }}>Marcar assinado</Botao>
      </div>
    </Dialogo>
  );
}

function ForaDoFunil({ etapa, funil, endereco }: { readonly etapa: Etapa; readonly funil: string; readonly endereco: string }) {
  return (
    <section data-workspace className="clay mx-auto max-w-3xl rounded-3xl p-6">
      <h1 className="text-lg font-semibold">{ROTULO_ETAPA[etapa]} não faz parte deste funil</h1>
      <p className="mt-1 text-sm text-texto-suave">O funil escolhido é {funil}. <Link to={endereco} className="text-primaria underline">Voltar ao funil</Link></p>
    </section>
  );
}

function ResumoDaEtapa({ etapa, quantos, papel }: { readonly etapa: Etapa; readonly quantos: number; readonly papel: PapelDeEtapa }) {
  const automacao = AUTOMACAO_ETAPA[etapa];
  return (
    <p data-pag className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-texto-suave">
      <strong className="text-sm text-texto">{quantos} {quantos === 1 ? 'negócio' : 'negócios'}</strong>
      <span className="flex items-center gap-1" title="Prazo da etapa"><Clock size={12} aria-hidden /> {SLA_ETAPA[etapa]}</span>
      <span className="flex items-center gap-1" title="Quem cuida da etapa"><UserRound size={12} aria-hidden /> {ROTULO_PAPEL_ETAPA[papel]}</span>
      {automacao ? <span className="flex items-center gap-1 text-primaria-escura"><Zap size={12} aria-hidden /> {automacao}</span> : null}
    </p>
  );
}

interface Acoes {
  readonly soltar: (id: string, faixa: Faixa) => void;
  readonly mover: (id: string, destino: Etapa) => void;
  readonly aviso: string;
  readonly dialogos: ReactNode;
}

/** Soltar numa coluna de status (troca o status, com as regras do card) e mudar de etapa pela tabela. */
function useAcoesDoWorkspace(perfil: Perfil, daEtapa: readonly Negocio[], hoje: string): Acoes {
  const { clientes } = useComercial();
  const troca = useTrocaDeStatus(perfil.nome);
  const [assinando, setAssinando] = useState<Negocio | null>(null);
  const [aviso, setAviso] = useState('');
  const edita = pode(perfil, 'funil', true);
  const altera = useAlteraNegocio();
  const nomeDe = (n: Negocio) => clienteDe(clientes, n.clienteId)?.nome ?? n.titulo;
  function soltar(id: string, faixa: Faixa) {
    const n = daEtapa.find((x) => x.id === id);
    if (!n || !edita || faixaDoNegocio(n, hoje) === faixa.id) return;
    if (!altera(n)) { setAviso(avisoDeOutro(n)); return; }
    const motivo = impedimentoDaFaixa(n, faixa, hoje);
    setAviso(motivo);
    if (motivo) return;
    if (faixa.alvo.tipo === 'assinar') setAssinando(n);
    else if (faixa.alvo.tipo === 'status') troca.escolher(n, nomeDe(n), faixa.alvo.status);
  }
  function mover(id: string, destino: Etapa) {
    const n = daEtapa.find((x) => x.id === id);
    if (!n || n.etapa === destino || !edita) return;
    if (!altera(n)) { setAviso(avisoDeOutro(n)); return; }
    const motivo = checarMudancaDeEtapa(n, destino, perfil.papel);
    setAviso(motivo);
    if (!motivo) irPara(n.id, destino, perfil.nome);
  }
  const dialogos = (
    <>
      {troca.janelas}
      {assinando ? <ConfirmarAssinatura negocio={assinando} nome={nomeDe(assinando)} autor={perfil.nome} aoFechar={() => setAssinando(null)} /> : null}
    </>
  );
  return { soltar, mover, aviso, dialogos };
}

interface PropsQuadro {
  readonly etapa: Etapa;
  readonly visao: 'kanban' | 'tabela';
  readonly daEtapa: readonly Negocio[];
  readonly hoje: string;
  readonly perfil: Perfil;
  readonly acoes: Acoes;
  readonly abrir: (id: string) => string;
}

/** Cards de uma coluna de status, na ordem da tela (ordem manual primeiro), com o card recém-solto já no destino. */
function daFaixa(daEtapa: readonly Negocio[], faixa: string, hoje: string, previa: Previa | null = null): readonly Negocio[] {
  const coluna = `faixa:${faixa}`;
  return naOrdemDaPrevia(ordenarNaColuna(daEtapa.filter((n) => colunaComPrevia(n.id, `faixa:${faixaDoNegocio(n, hoje)}`, previa) === coluna)), coluna, previa);
}

/** Arraste entre as colunas de status da etapa, com as mesmas regras do soltar. */
function ArrasteDaEtapa({ etapa, daEtapa, hoje, perfil, acoes, children }: Omit<PropsQuadro, 'visao' | 'abrir'> & { readonly children: (previa: Previa | null) => ReactNode }) {
  const { clientes } = useComercial();
  const faixaDoAlvo = (alvo: string) => FAIXAS_DA_ETAPA[etapa].find((f) => `faixa:${f.id}` === alvo);
  const achar = (id: string) => daEtapa.find((n) => n.id === id);
  const motivo = (id: string, alvo: string) => { const n = achar(id); const f = faixaDoAlvo(alvo); return n && f ? impedimentoDaFaixa(n, f, hoje) : ''; };
  const flutuante = (id: string) => { const n = achar(id); return n ? <CartaoFlutuante negocio={n} cliente={clienteDe(clientes, n.clienteId)} autor={perfil.nome} /> : null; };
  const nomeDoCard = (id: string) => { const n = achar(id); return n ? clienteDe(clientes, n.clienteId)?.nome ?? n.titulo : 'card'; };
  // Só reordena dentro da própria coluna: trocar de status passa por uma janela que pode ser cancelada.
  const posicionar = (id: string, alvo: string, indice: number) => {
    const n = achar(id);
    const f = faixaDoAlvo(alvo);
    if (n && f && faixaDoNegocio(n, hoje) === f.id) posicionarCards(reposicionar(daFaixa(daEtapa, f.id, hoje), id, indice));
  };
  return (
    <QuadroArrastavel habilitado={pode(perfil, 'funil', true)} motivo={motivo} soltar={(id, alvo) => { const f = faixaDoAlvo(alvo); if (f) acoes.soltar(id, f); }} posicionar={posicionar}
      pedeConfirmacao={(_id, alvo) => faixaDoAlvo(alvo)?.alvo.tipo !== 'assinar'}
      colunaDe={(id) => { const n = achar(id); return n ? `faixa:${faixaDoNegocio(n, hoje)}` : ''; }} flutuante={flutuante} nomeDoCard={nomeDoCard} nomeDaColuna={(alvo) => faixaDoAlvo(alvo)?.rotulo ?? alvo}>
      {children}
    </QuadroArrastavel>
  );
}

/** Colunas por status (cada uma anda na paginação) ou tabela. */
function QuadroDaEtapa({ etapa, visao, daEtapa, hoje, perfil, acoes, abrir }: PropsQuadro) {
  const { clientes } = useComercial();
  const quadro = useRef<HTMLDivElement>(null);
  useAteOFundo(quadro, `${etapa}-${visao}`);
  useRolarQuadro(quadro, `${etapa}-${visao}`);
  if (visao === 'tabela') return <div data-pag><TabelaFunil negocios={daEtapa} clientes={clientes} mover={acoes.mover} abrir={abrir} /></div>;
  return (
    <ArrasteDaEtapa etapa={etapa} daEtapa={daEtapa} hoje={hoje} perfil={perfil} acoes={acoes}>
      {(previa) => (<div ref={quadro} className="quadro-rolavel deslizar-x sem-entrada colunas-entram -mx-4 grid auto-cols-[20rem] grid-flow-col gap-4 overflow-x-auto px-4 pt-1 pb-6 md:-mx-8 md:px-8">
        {FAIXAS_DA_ETAPA[etapa].map((f, i) => (
          <ColunaStatus key={f.id} ordem={i} etapa={etapa} faixa={f} negocios={daFaixa(daEtapa, f.id, hoje, previa)} clientes={clientes} autor={perfil.nome} abrir={abrir} />
        ))}
      </div>)}
    </ArrasteDaEtapa>
  );
}

export function TelaEtapa({ perfil }: { readonly perfil: Perfil }) {
  const params = useParams();
  const etapa = etapaDaRota(params.etapa);
  const ctx = useContextoFunil(perfil);
  const { negocios, clientes, config } = useComercial();
  const navegar = useNavigate();
  const hoje = agoraNaLoja().slice(0, 10);
  const etapas = etapasDoFunil(ctx.funil);
  const daEtapa = negocios.filter((n) => n.etapa === etapa && doFunil(n, ctx.funil) && ctx.filtrar(n));
  const acoes = useAcoesDoWorkspace(perfil, daEtapa, hoje);
  const enderecoFunil = `/comercial${ctx.busca}`;
  const enderecoEtapa = (e: Etapa) => `/comercial/etapa/${e}${ctx.busca}`;
  const { raiz, antes, depois, ir } = usePaginacao(etapas, etapa, enderecoEtapa, params.id === undefined);
  const voltar = () => { if (etapa) void fecharEtapa(etapa, () => void navegar(enderecoFunil)); };
  useEscVolta(voltar, params.id === undefined);
  if (!etapa) return <Navigate to="/comercial" replace />;
  if (!etapas.includes(etapa)) return <ForaDoFunil etapa={etapa} funil={ROTULO_FUNIL[ctx.funil]} endereco={enderecoFunil} />;

  const edita = pode(perfil, 'funil', true);
  const pessoas = [...new Set(negocios.flatMap((n) => [n.vendedora, n.projetista]).filter(Boolean))].sort();
  const vendedores = [...new Set(negocios.map((n) => n.vendedora).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const nomesClientes = [...new Set(negocios.filter((n) => n.etapa === etapa && doFunil(n, ctx.funil) && passaNoFiltro(ctx.pessoas, [], [n.vendedora, n.projetista], '')).map((n) => nomeDoCliente(clientes, n)))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const abrir = (id: string) => `/comercial/etapa/${etapa}/negocio/${id}${ctx.busca}`;

  return (
    <section ref={raiz} data-workspace className="flex flex-col gap-4">
      <TrilhaEtapa etapa={etapa} numero={etapas.indexOf(etapa) + 1} total={etapas.length} antes={antes} depois={depois} enderecoFunil={enderecoFunil} enderecoEtapa={enderecoEtapa} voltar={voltar} irPara={(e) => ir(e === antes ? -1 : 1)} />
      <LinhaDeFiltros>
        <FiltroPessoas escolhidas={ctx.pessoas} mudar={(pessoas) => ctx.mudar({ pessoas })} pessoas={pessoas} travado={ctx.travado} rotuloTravado={ctx.rotuloTravado}
          clientes={nomesClientes} clientesEscolhidos={ctx.clientes} mudarClientes={(c) => ctx.mudar({ clientes: c })} limpar={() => ctx.mudar({ pessoas: [], clientes: [] })} vendedores={ctx.meus.length > 0 ? [] : vendedores} meus={ctx.meus} />
        <SeletorVisao visao={ctx.visao} setVisao={(visao) => ctx.mudar({ visao })} rotuloQuadro="Por status" />
      </LinhaDeFiltros>
      <ResumoDaEtapa etapa={etapa} quantos={daEtapa.length} papel={config.responsaveis[etapa]} />
      <div data-pag><ParaHoje negocios={daEtapa} clientes={clientes} responsaveis={config.responsaveis} /></div>
      {acoes.aviso ? <p role="alert" className="rounded-lg bg-alerta/10 p-3 text-sm text-alerta">{acoes.aviso}</p> : null}
      {edita ? null : <AvisoSoLeitura texto="Seu perfil só vê o funil: dá para abrir os negócios, mas não mudar etapa nem status." />}
      <SoLeitura editar={edita}>
        <QuadroDaEtapa etapa={etapa} visao={ctx.visao} daEtapa={daEtapa} hoje={hoje} perfil={perfil} acoes={acoes} abrir={abrir} />
      </SoLeitura>
      {acoes.dialogos}
      <Outlet />
    </section>
  );
}
