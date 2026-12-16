/**
 * DMC:    FTT-30-10-00-400A
 * Título: Comercial › Funil › Quadro do funil
 * BREX:   FTT-00-00-00-022A
 *
 * Funil, pessoa e visão vêm do endereço (voltar e recarregar não perdem o filtro). Clicar no
 * cabeçalho de uma etapa abre o workspace dela, com transição.
 */
import { Fragment, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { CircleCheckBig } from 'lucide-react';
import { criaLead, pode, type Perfil } from '@/features/10-acesso';
import { irPara } from '../../00-base/acoes-agenda';
import { doFunil, etapasDoFunil } from '../../00-base/funis';
import { posicionarCards } from '../../00-base/acoes-negocio';
import { checarMudancaDeEtapa } from '../../00-base/logic';
import { ROTULO_ETAPA, type Cliente, type Etapa, type Negocio } from '../../00-base/schemas';
import { clienteDe, useComercial } from '../../00-base/store';
import { AvisoSoLeitura, SoLeitura } from '../../00-base/components/SoLeitura';
import { propostaDoNegocio } from '../../30-negociacao/doNegocio';
import { COLUNA_FECHADO, colunaNoQuadro, estaFechado, etapaDaRota, ordenarNaColuna, reposicionar, passaNoFiltro, vendedoresDoFiltro } from '../logic';
import { abrirEtapa, useEntrouPorTransicao } from '../transicao';
import { nomeDoCliente, useContextoFunil, useMemoriaDeRolagem } from '../useContextoFunil';
import { useAteOFundo } from '../useAteOFundo';
import { useRolarQuadro } from '../useRolarQuadro';
import { naOrdemDaPrevia, QuadroArrastavel } from './Arraste';
import { colunaComPrevia, type Previa } from './PreviaDoArraste';
import { BotaoNovoLead } from '../../40-clientes/components/JanelaNovoLead';
import { CartaoFlutuante } from './CartaoNegocio';
import { ColunaFechado, useFechadoAberto } from './ColunaFechado';
import { ColunaFunil } from './ColunaFunil';
import { BarraFunil, LinhaDeFiltros, SeletorFunil, SeletorVisao } from './FiltrosFunil';
import { FiltroPessoas } from './FiltroPessoas';
import { ParaHoje } from './ParaHoje';
import { TabelaFunil } from './TabelaFunil';
import { avisoDeOutro, useAlteraNegocio } from '../../00-base/edicao';

const etapaDoAlvo = (alvo: string): Etapa | undefined => etapaDaRota(alvo.replace(/^etapa:/, ''));

/** Cards de uma coluna na ordem da tela (ordem manual primeiro), com o card recém-solto já no destino. */
function daColunaDoQuadro(visiveis: readonly Negocio[], coluna: string, previa: Previa | null = null): readonly Negocio[] {
  return naOrdemDaPrevia(ordenarNaColuna(visiveis.filter((n) => colunaComPrevia(n.id, colunaNoQuadro(n), previa) === coluna)), coluna, previa);
}

/** Cards de uma etapa (os fechados ficam na coluna Fechado, não na Contrato). */
function daColuna(visiveis: readonly Negocio[], etapa: Etapa, previa: Previa | null = null): readonly Negocio[] {
  return daColunaDoQuadro(visiveis, `etapa:${etapa}`, previa);
}

const NA_FECHADO = 'Fechado recebe o negócio quando o contrato é marcado como assinado, na etapa Contrato.';
const SAI_DO_FECHADO = 'Negócio fechado (contrato assinado) não volta para o funil pelo arraste.';

interface PropsArraste {
  readonly perfil: Perfil;
  readonly edita: boolean;
  readonly mover: (id: string, etapa: Etapa) => void;
  /** Cards na tela (com os filtros), para achar os vizinhos de onde o card cai. */
  readonly visiveis: readonly Negocio[];
  readonly children: (previa: Previa | null) => ReactNode;
}

/** Arraste entre as etapas do funil, com as mesmas regras do mover (pular etapa só a gestão). */
function ArrasteDoFunil({ perfil, edita, mover, visiveis, children }: PropsArraste) {
  const { negocios, clientes } = useComercial();
  const achar = (id: string) => negocios.find((n) => n.id === id);
  const motivo = (id: string, alvo: string) => {
    const n = achar(id);
    if (!n || colunaNoQuadro(n) === alvo) return '';
    if (alvo === COLUNA_FECHADO) return NA_FECHADO;
    if (estaFechado(n)) return SAI_DO_FECHADO;
    const destino = etapaDoAlvo(alvo);
    return destino && n.etapa !== destino ? checarMudancaDeEtapa(n, destino, perfil.papel) : '';
  };
  const flutuante = (id: string) => { const n = achar(id); return n ? <CartaoFlutuante negocio={n} cliente={clienteDe(clientes, n.clienteId)} autor={perfil.nome} /> : null; };
  const nomeDoCard = (id: string) => { const n = achar(id); return n ? clienteDe(clientes, n.clienteId)?.nome ?? n.titulo : 'card'; };
  const nomeDaColuna = (alvo: string) => { if (alvo === COLUNA_FECHADO) return 'Fechado'; const e = etapaDoAlvo(alvo); return e ? ROTULO_ETAPA[e] : alvo; };
  const posicionar = (id: string, alvo: string, indice: number) => { const e = etapaDoAlvo(alvo); if (e) posicionarCards(reposicionar(daColuna(visiveis, e), id, indice)); };
  return (
    <QuadroArrastavel habilitado={edita} motivo={motivo} soltar={(id, alvo) => { const e = etapaDoAlvo(alvo); if (e) mover(id, e); }} posicionar={posicionar} colunaDe={(id) => { const n = achar(id); return n ? colunaNoQuadro(n) : ''; }} flutuante={flutuante} nomeDoCard={nomeDoCard} nomeDaColuna={nomeDaColuna}>
      {children}
    </QuadroArrastavel>
  );
}

/** Na Tabela, os fechados também começam escondidos; o mesmo botão da coluna mostra e esconde. */
function BotaoFechadosNaTabela({ total, aberto, mudar }: { readonly total: number; readonly aberto: boolean; readonly mudar: (aberto: boolean) => void }) {
  return (
    <button type="button" onClick={() => mudar(!aberto)} aria-pressed={aberto}
      className="flex min-h-9 items-center gap-1.5 self-start rounded-full bg-[var(--clay-menta)] px-3.5 py-1.5 text-xs font-semibold shadow-[inset_0_2px_3px_rgb(255_255_255/0.6),0_4px_10px_-6px_rgb(56_61_75/0.3)] transition-[filter] hover:brightness-105">
      <CircleCheckBig size={13} aria-hidden className="shrink-0 opacity-70" />
      {aberto ? 'Esconder os fechados' : 'Mostrar os fechados'}
      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-superficie/55 px-1 tabular-nums">{total}</span>
    </button>
  );
}

interface PropsTabela {
  readonly negocios: readonly Negocio[];
  readonly clientes: readonly Cliente[];
  readonly mover: (id: string, etapa: Etapa) => void;
  readonly etapaPara: (etapa: Etapa) => string;
  readonly aberto: boolean;
  readonly mudar: (aberto: boolean) => void;
}

function TabelaComFechados({ negocios, aberto, mudar, ...resto }: PropsTabela) {
  const fechados = negocios.filter(estaFechado).length;
  return (
    <div className="flex flex-col gap-2">
      {fechados > 0 || aberto ? <BotaoFechadosNaTabela total={fechados} aberto={aberto} mudar={mudar} /> : null}
      <TabelaFunil negocios={aberto ? negocios : negocios.filter((n) => !estaFechado(n))} {...resto} />
    </div>
  );
}

export function TelaFunil({ perfil }: { readonly perfil: Perfil }) {
  const { negocios, clientes, config, profissionais } = useComercial();
  const ctx = useContextoFunil(perfil);
  const navegar = useNavigate();
  const quadro = useRef<HTMLDivElement>(null);
  const semEntrada = useEntrouPorTransicao();
  const edita = pode(perfil, 'funil', true);
  const altera = useAlteraNegocio();
  const [aviso, setAviso] = useState('');
  const [fechadoAberto, setFechadoAberto] = useFechadoAberto();
  const { funil, filtrar } = ctx;
  const visiveis = useMemo(() => negocios.filter((n) => doFunil(n, funil) && filtrar(n)), [negocios, funil, filtrar]);
  const pessoas = [...new Set(negocios.flatMap((n) => [n.vendedora, n.projetista]).filter(Boolean))].sort();
  const vendedores = vendedoresDoFiltro(negocios, profissionais);
  const nomesClientes = useMemo(() => [...new Set(negocios.filter((n) => doFunil(n, funil) && passaNoFiltro(ctx.pessoas, [], [n.vendedora, n.projetista], '')).map((n) => nomeDoCliente(clientes, n)))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [negocios, clientes, funil, ctx.pessoas]);
  const carteira = visiveis.filter((n) => n.situacao === 'aberto').reduce((s, n) => s + (propostaDoNegocio(n, config.parametros)?.negociado ?? 0), 0);
  useMemoriaDeRolagem(`ftt-funil:${ctx.busca}`, quadro);
  useAteOFundo(quadro, ctx.visao);
  useRolarQuadro(quadro, ctx.visao);

  function mover(negocioId: string, etapa: Etapa) {
    const n = negocios.find((x) => x.id === negocioId);
    if (!n || n.etapa === etapa || !edita) return;
    if (!altera(n)) { setAviso(avisoDeOutro(n)); return; }
    const motivo = checarMudancaDeEtapa(n, etapa, perfil.papel);
    setAviso(motivo);
    if (!motivo) irPara(n.id, etapa, perfil.nome);
  }
  const endereco = (etapa: Etapa) => `/comercial/etapa/${etapa}${ctx.busca}`;
  const abrir = (etapa: Etapa, pilula: HTMLElement) => void abrirEtapa(pilula, () => void navegar(endereco(etapa)));

  return (
    <section data-funil className={`flex flex-col gap-4 ${semEntrada ? 'sem-entrada-dupla' : ''}`}>
      <BarraFunil carteira={carteira} bloqueados={visiveis.filter((n) => n.bloqueio).length} />
      <LinhaDeFiltros direita={criaLead(perfil) ? <BotaoNovoLead /> : null}>
        <FiltroPessoas escolhidas={ctx.pessoas} mudar={(pessoas) => ctx.mudar({ pessoas })} pessoas={pessoas} travado={ctx.travado} rotuloTravado={ctx.rotuloTravado}
          clientes={nomesClientes} clientesEscolhidos={ctx.clientes} mudarClientes={(c) => ctx.mudar({ clientes: c })} limpar={() => ctx.mudar({ pessoas: [], clientes: [] })} vendedores={ctx.meus.length > 0 ? [] : vendedores} meus={ctx.meus} />
        <SeletorVisao visao={ctx.visao} setVisao={(visao) => ctx.mudar({ visao })} rotuloQuadro="Kanban" />
        <SeletorFunil funil={funil} setFunil={(f) => ctx.mudar({ funil: f })} />
      </LinhaDeFiltros>
      <ParaHoje negocios={visiveis} clientes={clientes} responsaveis={config.responsaveis} />
      {aviso ? <p role="alert" className="rounded-lg bg-alerta/10 p-3 text-sm text-alerta">{aviso}</p> : null}
      {edita ? null : <AvisoSoLeitura texto="Seu perfil só vê o funil: dá para abrir os negócios, mas não mudar etapa nem status." />}
      <SoLeitura editar={edita}>
      {ctx.visao === 'tabela' ? <TabelaComFechados negocios={visiveis} clientes={clientes} mover={mover} etapaPara={endereco} aberto={fechadoAberto} mudar={setFechadoAberto} /> : (
        <ArrasteDoFunil perfil={perfil} edita={edita} mover={mover} visiveis={visiveis}>
          {(previa) => (<div ref={quadro} className="quadro-rolavel deslizar-x sem-entrada colunas-entram -mx-4 flex gap-4 overflow-x-auto px-4 pt-1 pb-6 md:-mx-8 md:px-8">
            {etapasDoFunil(funil).map((etapa, i) => (
              <Fragment key={etapa}>
                <ColunaFunil numero={i + 1} etapa={etapa} papel={config.responsaveis[etapa]} negocios={daColuna(visiveis, etapa, previa)} clientes={clientes} autor={perfil.nome} endereco={endereco(etapa)} abrir={abrir} />
                {etapa === 'contrato' ? <ColunaFechado ordem={i + 1} negocios={daColunaDoQuadro(visiveis, COLUNA_FECHADO, previa)} clientes={clientes} autor={perfil.nome} aberto={fechadoAberto} mudar={setFechadoAberto} /> : null}
              </Fragment>
            ))}
          </div>)}
        </ArrasteDoFunil>
      )}
      </SoLeitura>
    </section>
  );
}
