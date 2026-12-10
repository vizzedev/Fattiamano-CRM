/**
 * DMC:    FTT-40-10-80-400A
 * Título: Operação › Funil › Workspace da etapa (colunas por status ou tabela), como o workspace do comercial
 * BREX:   FTT-00-00-00-022A
 *
 * Clicar na pílula da etapa no funil abre aqui, com a pílula crescendo até cobrir a página. As
 * mesmas obras do funil, só as da etapa, pelos status dela; setas ← e → vão às etapas vizinhas e
 * Esc volta ao funil.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Clock, UserRound } from 'lucide-react';
import { colunaComPrevia, entrarNaPagina, fecharEtapa, FiltroPessoas, LinhaDeFiltros, naOrdemDaPrevia, QuadroArrastavel, sairDaPagina, SeletorVisao, useAteOFundo, useRolarQuadro, type Previa, type Sentido } from '@/features/30-comercial';
import { FAIXAS_OP, faixaDaObra } from '../faixas';
import { checarMovimento, proximaEtapa } from '../logic';
import { ETAPAS_OP, RESPONSAVEL_ETAPA_OP, SLA_ETAPA_OP, type EtapaOp, type Obra } from '../schemas';
import { moverPara, mudarStatus, useObras } from '../store';
import { useFiltroOp } from '../useFiltroOp';
import { CartaoObraFlutuante } from './CartaoObra';
import { ColunaStatusOp } from './ColunaStatusOp';
import { ParaHojeOp } from './ParaHojeOp';
import { TabelaOp } from './TabelaOp';
import { TrilhaEtapaOp } from './TrilhaEtapaOp';

/** Fora de campo, diálogo ou painel: a tecla vale para a tela. */
function teclaDaTela(e: KeyboardEvent): boolean {
  const alvo = e.target instanceof HTMLElement ? e.target : null;
  return !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && !document.querySelector('dialog[open], [role="dialog"]') && !alvo?.closest('input, select, textarea, [contenteditable="true"]');
}

/** ← e → levam às etapas vizinhas; Esc volta ao funil. */
function useTeclas(ir: (s: Sentido) => void, voltar: () => void): void {
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (!teclaDaTela(e)) return;
      if (e.key === 'Escape') voltar();
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); ir(e.key === 'ArrowLeft' ? -1 : 1); }
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [ir, voltar]);
}

const sentidoDoEstado = (estado: unknown): Sentido | undefined => {
  const pag: unknown = typeof estado === 'object' && estado !== null ? Reflect.get(estado, 'pag') : undefined;
  return pag === 1 || pag === -1 ? pag : undefined;
};

/** Paginação entre workspaces: a página sai para um lado, navega e a nova entra pelo outro. */
function usePaginacao(etapa: EtapaOp, endereco: (e: EtapaOp) => string) {
  const raiz = useRef<HTMLElement>(null);
  const indo = useRef(false);
  const navegar = useNavigate();
  const local = useLocation();
  const i = ETAPAS_OP.indexOf(etapa);
  const antes = ETAPAS_OP[i - 1];
  const depois = ETAPAS_OP[i + 1];
  const ir = (sentido: Sentido) => {
    const destino = sentido === 1 ? depois : antes;
    if (!destino || indo.current) return;
    indo.current = true;
    void sairDaPagina(raiz.current, sentido).then(() => { indo.current = false; void navegar(endereco(destino), { state: { pag: sentido } }); });
  };
  useLayoutEffect(() => {
    const sentido = sentidoDoEstado(local.state);
    if (sentido) entrarNaPagina(raiz.current, sentido);
  }, [local.key, local.state]);
  return { raiz, antes, depois, ir };
}

function daFaixa(obras: readonly Obra[], faixa: string, previa: Previa | null): readonly Obra[] {
  const coluna = `faixa:${faixa}`;
  return naOrdemDaPrevia(obras.filter((o) => colunaComPrevia(o.id, `faixa:${faixaDaObra(o)}`, previa) === coluna), coluna, previa);
}

interface PropsQuadro {
  readonly etapa: EtapaOp;
  readonly obras: readonly Obra[];
  readonly avancar: (id: string) => void;
}

/** Colunas por status da etapa; soltar noutra coluna muda o status (com confirmação). */
function QuadroDaEtapa({ etapa, obras, avancar }: PropsQuadro) {
  const quadro = useRef<HTMLDivElement>(null);
  useAteOFundo(quadro, etapa);
  useRolarQuadro(quadro, etapa);
  const faixas = FAIXAS_OP[etapa];
  const achar = (id: string) => obras.find((o) => o.id === id);
  const faixaDoAlvo = (alvo: string) => faixas.find((f) => `faixa:${f.id}` === alvo);
  const flutuante = (id: string) => { const o = achar(id); return o ? <CartaoObraFlutuante obra={o} /> : null; };
  return (
    <QuadroArrastavel habilitado motivo={() => ''} soltar={(id, alvo) => { const f = faixaDoAlvo(alvo); if (f) mudarStatus(id, f.id); }} posicionar={() => undefined}
      colunaDe={(id) => { const o = achar(id); return o ? `faixa:${faixaDaObra(o)}` : ''; }} flutuante={flutuante} nomeDoCard={(id) => achar(id)?.cliente ?? 'obra'} nomeDaColuna={(alvo) => faixaDoAlvo(alvo)?.rotulo ?? alvo}>
      {(previa) => (<div ref={quadro} className="quadro-rolavel deslizar-x sem-entrada colunas-entram -mx-4 grid auto-cols-[20rem] grid-flow-col gap-4 overflow-x-auto px-4 pt-1 pb-6 md:-mx-8 md:px-8">
        {faixas.map((f, i) => <ColunaStatusOp key={f.id} ordem={i} etapa={etapa} faixa={f} obras={daFaixa(obras, f.id, previa)} avancar={avancar} />)}
      </div>)}
    </QuadroArrastavel>
  );
}

const prazo = (e: EtapaOp): string => (SLA_ETAPA_OP[e] > 0 ? `${SLA_ETAPA_OP[e]} dias` : 'sem prazo');

function Workspace({ etapa }: { readonly etapa: EtapaOp }) {
  const obras = useObras();
  const filtro = useFiltroOp();
  const navegar = useNavigate();
  const [aviso, setAviso] = useState('');
  const enderecoFunil = `/operacao${filtro.busca}`;
  const enderecoEtapa = (e: EtapaOp) => `/operacao/etapa/${e}${filtro.busca}`;
  const { raiz, antes, depois, ir } = usePaginacao(etapa, enderecoEtapa);
  const voltar = () => void fecharEtapa(etapa, () => void navegar(enderecoFunil));
  useTeclas(ir, voltar);
  const daEtapa = obras.filter((o) => o.etapa === etapa && filtro.filtrar(o));
  const pessoas = [...new Set(obras.flatMap((o) => [o.vendedora, o.projetista]))].sort();
  const nomesClientes = [...new Set(obras.filter((o) => o.etapa === etapa).map((o) => o.cliente))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  function mover(id: string, destino: EtapaOp) {
    const o = obras.find((x) => x.id === id);
    if (!o || o.etapa === destino) return;
    const motivo = checarMovimento(o, destino);
    setAviso(motivo);
    if (!motivo) moverPara(id, destino);
  }
  const avancar = (id: string) => { const o = obras.find((x) => x.id === id); if (o) mover(id, proximaEtapa(o.etapa)); };
  return (
    <section ref={raiz} data-workspace className="flex flex-col gap-4">
      <TrilhaEtapaOp etapa={etapa} antes={antes} depois={depois} enderecoFunil={enderecoFunil} enderecoEtapa={enderecoEtapa} voltar={voltar} irPara={(e) => ir(e === antes ? -1 : 1)} />
      <LinhaDeFiltros>
        <FiltroPessoas escolhidas={filtro.pessoas} mudar={(p) => filtro.mudar({ pessoas: p })} pessoas={pessoas} travado={false}
          clientes={nomesClientes} clientesEscolhidos={filtro.clientes} mudarClientes={(c) => filtro.mudar({ clientes: c })} limpar={() => filtro.mudar({ pessoas: [], clientes: [] })} />
        <SeletorVisao visao={filtro.visao} setVisao={(visao) => filtro.mudar({ visao })} rotuloQuadro="Por status" />
      </LinhaDeFiltros>
      <p data-pag className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-texto-suave">
        <strong className="text-sm text-texto">{daEtapa.length} {daEtapa.length === 1 ? 'obra' : 'obras'}</strong>
        <span className="flex items-center gap-1" title="Prazo da etapa"><Clock size={12} aria-hidden /> {prazo(etapa)}</span>
        <span className="flex items-center gap-1" title="Quem cuida da etapa"><UserRound size={12} aria-hidden /> {RESPONSAVEL_ETAPA_OP[etapa]}</span>
      </p>
      <div data-pag><ParaHojeOp obras={daEtapa} /></div>
      {aviso ? <p role="alert" className="rounded-lg bg-alerta/10 p-3 text-sm text-alerta">{aviso}</p> : null}
      {filtro.visao === 'tabela' ? <div data-pag><TabelaOp obras={daEtapa} mover={mover} /></div> : <QuadroDaEtapa etapa={etapa} obras={daEtapa} avancar={avancar} />}
    </section>
  );
}

export function TelaEtapaOp() {
  const { etapa: daRota } = useParams();
  const etapa = ETAPAS_OP.find((e) => e === daRota);
  if (!etapa) return <Navigate to="/operacao" replace />;
  return <Workspace key={etapa} etapa={etapa} />;
}
