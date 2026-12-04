/**
 * DMC:    FTT-30-10-45-400A
 * Título: Comercial › Funil › Workspace da etapa (colunas por status ou tabela, painel do negócio)
 * BREX:   FTT-00-00-00-022A
 *
 * Os mesmos negócios do funil, só os da etapa aberta, espalhados pelos status dela. Mover um card
 * aqui muda o mesmo negócio que aparece no funil e na tela do negócio (não há cópia).
 */
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, Navigate, Outlet, useNavigate, useParams } from 'react-router-dom';
import { Zap } from 'lucide-react';
import { Botao } from '@/components/ui';
import { agoraNaLoja } from '@/lib/formato';
import { pode, type Perfil } from '@/features/10-acesso';
import { irPara, marcarAssinado } from '../../00-base/acoes-agenda';
import { ROTULO_PAPEL_ETAPA } from '../../00-base/etapas';
import { AUTOMACAO_ETAPA, doFunil, etapasDoFunil, ROTULO_FUNIL, SLA_ETAPA } from '../../00-base/funis';
import { checarMudancaDeEtapa } from '../../00-base/logic';
import { ROTULO_ETAPA, type Etapa, type Negocio, type PapelDeEtapa } from '../../00-base/schemas';
import { clienteDe, useComercial } from '../../00-base/store';
import { AvisoSoLeitura, SoLeitura } from '../../00-base/components/SoLeitura';
import { etapaDaRota, FAIXAS_DA_ETAPA, faixaDoNegocio, impedimentoDaFaixa, vizinhasNoFunil, type Faixa, type Visao } from '../logic';
import { transicionar, useEntrouPorTransicao } from '../transicao';
import { useContextoFunil } from '../useContextoFunil';
import { ColunaStatus } from './ColunaStatus';
import { Dialogo } from './Dialogo';
import { FiltroPessoas } from './FiltrosFunil';
import { ParaHoje } from './ParaHoje';
import { useTrocaDeStatus } from './SeletorStatus';
import { TabelaFunil } from './TabelaFunil';
import { TrilhaEtapa } from './TrilhaEtapa';

const SELECT = 'clay h-10 rounded-full px-4 text-sm font-medium text-texto';

interface EstiloArea extends CSSProperties {
  readonly '--vt': string;
}

/** Nome da área na transição: a coluna do funil cresce até virar este quadro (tokens.css). */
const areaVt = (etapa: Etapa): EstiloArea => ({ '--vt': `area-${etapa}` });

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

interface PropsResumo {
  readonly etapa: Etapa;
  readonly quantos: number;
  readonly papel: PapelDeEtapa;
  readonly visao: Visao;
  readonly setVisao: (v: Visao) => void;
}

function ResumoDaEtapa({ etapa, quantos, papel, visao, setVisao }: PropsResumo) {
  const automacao = AUTOMACAO_ETAPA[etapa];
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <p className="mr-auto text-sm text-texto-suave">
        <strong className="text-texto">{quantos} {quantos === 1 ? 'negócio' : 'negócios'}</strong> · SLA {SLA_ETAPA[etapa]} · {ROTULO_PAPEL_ETAPA[papel]}
        {automacao ? <span className="ml-2 inline-flex items-center gap-1 text-primaria-escura"><Zap size={12} aria-hidden /> {automacao}</span> : null}
      </p>
      <select aria-label="Visão" value={visao} onChange={(e) => setVisao(e.currentTarget.value === 'tabela' ? 'tabela' : 'kanban')} className={SELECT}>
        <option value="kanban">Por status</option>
        <option value="tabela">Tabela</option>
      </select>
    </div>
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
  const nomeDe = (n: Negocio) => clienteDe(clientes, n.clienteId)?.nome ?? n.titulo;
  function soltar(id: string, faixa: Faixa) {
    const n = daEtapa.find((x) => x.id === id);
    if (!n || !edita || faixaDoNegocio(n, hoje) === faixa.id) return;
    const motivo = impedimentoDaFaixa(n, faixa, hoje);
    setAviso(motivo);
    if (motivo) return;
    if (faixa.alvo.tipo === 'assinar') setAssinando(n);
    else if (faixa.alvo.tipo === 'status') troca.escolher(n, nomeDe(n), faixa.alvo.status);
  }
  function mover(id: string, destino: Etapa) {
    const n = daEtapa.find((x) => x.id === id);
    if (!n || n.etapa === destino || !edita) return;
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

export function TelaEtapa({ perfil }: { readonly perfil: Perfil }) {
  const params = useParams();
  const etapa = etapaDaRota(params.etapa);
  const ctx = useContextoFunil(perfil);
  const { negocios, clientes, config } = useComercial();
  const navegar = useNavigate();
  const semEntrada = useEntrouPorTransicao();
  const hoje = agoraNaLoja().slice(0, 10);
  const etapas = etapasDoFunil(ctx.funil);
  const daEtapa = negocios.filter((n) => n.etapa === etapa && doFunil(n, ctx.funil) && ctx.filtrar(n));
  const acoes = useAcoesDoWorkspace(perfil, daEtapa, hoje);
  const enderecoFunil = `/comercial${ctx.busca}`;
  const voltar = () => transicionar(() => void navegar(enderecoFunil), '[data-funil]', etapa ? { etapa, abrindo: false } : undefined);
  useEscVolta(voltar, params.id === undefined);
  if (!etapa) return <Navigate to="/comercial" replace />;
  if (!etapas.includes(etapa)) return <ForaDoFunil etapa={etapa} funil={ROTULO_FUNIL[ctx.funil]} endereco={enderecoFunil} />;

  const edita = pode(perfil, 'funil', true);
  const pessoas = [...new Set(negocios.flatMap((n) => [n.vendedora, n.projetista]).filter(Boolean))].sort();
  const { antes, depois } = vizinhasNoFunil(etapas, etapa);
  const enderecoEtapa = (e: Etapa) => `/comercial/etapa/${e}${ctx.busca}`;
  const abrir = (id: string) => `/comercial/etapa/${etapa}/negocio/${id}${ctx.busca}`;

  return (
    <section data-workspace className={`flex flex-col gap-4 ${semEntrada ? 'sem-entrada-dupla' : ''}`}>
      <TrilhaEtapa etapa={etapa} numero={etapas.indexOf(etapa) + 1} total={etapas.length} antes={antes} depois={depois} enderecoFunil={enderecoFunil} enderecoEtapa={enderecoEtapa} voltar={voltar} irPara={(e) => void navegar(enderecoEtapa(e))} />
      <ResumoDaEtapa etapa={etapa} quantos={daEtapa.length} papel={config.responsaveis[etapa]} visao={ctx.visao} setVisao={(visao) => ctx.mudar({ visao })} />
      <FiltroPessoas pessoa={ctx.pessoa} setPessoa={(pessoa) => ctx.mudar({ pessoa })} pessoas={pessoas} travado={ctx.travado} rotuloTravado={ctx.rotuloTravado} />
      <ParaHoje negocios={daEtapa} clientes={clientes} responsaveis={config.responsaveis} />
      {acoes.aviso ? <p role="alert" className="rounded-lg bg-alerta/10 p-3 text-sm text-alerta">{acoes.aviso}</p> : null}
      {edita ? null : <AvisoSoLeitura texto="Seu perfil só vê o funil: dá para abrir os negócios, mas não mudar etapa nem status." />}
      <SoLeitura editar={edita}>
        {ctx.visao === 'tabela' ? <TabelaFunil negocios={daEtapa} clientes={clientes} mover={acoes.mover} abrir={abrir} /> : (
          <div data-area style={areaVt(etapa)} className="vt deslizar-x sem-entrada colunas-entram -mx-4 grid auto-cols-[minmax(16.5rem,1fr)] grid-flow-col gap-4 overflow-x-auto px-4 pt-1 pb-6 md:-mx-8 md:px-8">
            {FAIXAS_DA_ETAPA[etapa].map((f, i) => (
              <ColunaStatus key={f.id} ordem={i} etapa={etapa} faixa={f} negocios={daEtapa.filter((n) => faixaDoNegocio(n, hoje) === f.id)} clientes={clientes} autor={perfil.nome} soltar={acoes.soltar} abrir={abrir} />
            ))}
          </div>
        )}
      </SoLeitura>
      {acoes.dialogos}
      <Outlet />
    </section>
  );
}
