/**
 * DMC:    FTT-30-10-10-400A
 * Título: Comercial › Funil › Cartão do negócio
 * BREX:   FTT-00-00-00-022A
 */
import { Link, useLocation } from 'react-router-dom';
import { CalendarDays, ChevronLeft, ChevronRight, Compass, Lock, UserRound } from 'lucide-react';
import { brlCurto, dataRelativa, agoraNaLoja } from '@/lib/formato';
import { irPara } from '../../00-base/acoes-agenda';
import { codigoDoNegocio, etapaVizinha } from '../../00-base/funis';
import { compromissoDaEtapa, PENDENTES, responsavelDaEtapa, textoResponsavel } from '../../00-base/etapas';
import { alertaDoNegocio, rotuloVersao, textoDoAlerta } from '../../00-base/logic';
import { acaoPrincipal } from '../../00-base/proxima-acao';
import { ROTULO_ETAPA, type Bloqueio, type Cliente, type Negocio } from '../../00-base/schemas';
import { useComercial } from '../../00-base/store';
import { propostaDoNegocio } from '../../30-negociacao/doNegocio';
import type { Proposta } from '../../30-negociacao/logic';
import { useCartaoArrastavel } from './Arraste';
import { BotaoAcao } from './BotaoAcao';
import { MenuCartao } from './MenuCartao';
import { SeletorStatus } from './SeletorStatus';

/** Prazo da etapa, quando ela tem um (projeto ou nutrição). */
function textoDePrazo(n: Negocio): string | null {
  if (n.etapa === 'projeto' && n.prazoProjeto) return n.status === 'pronto' ? 'Projeto pronto' : `Entrega ${dataRelativa(n.prazoProjeto)}`;
  return n.etapa === 'nutricao' && n.retomarEm ? `Retomar ${dataRelativa(n.retomarEm)}` : null;
}

/** Valor do negócio; com contrato, o total do contrato (inclui a taxa do cartão, quando houver). */
function textoDoValor(n: Negocio, p: Proposta | null): string {
  const tipo = n.tipo === 'soltos' ? 'Móveis soltos' : 'Planejados';
  if (!p) return tipo;
  const valor = n.contrato ? p.totalCliente : p.negociado;
  return `${brlCurto(valor)} · ${n.tipo === 'soltos' ? tipo : rotuloVersao(n.versaoProjeto) || 'sem projeto'}`;
}

/** Linha de apoio: data do compromisso, prazo da etapa ou valor. */
function Detalhe({ negocio }: { readonly negocio: Negocio }) {
  const { parametros } = useComercial().config;
  const c = compromissoDaEtapa(negocio);
  if (c && c.inicio !== '' && PENDENTES.has(c.status)) {
    return <><CalendarDays size={12} aria-hidden /> {dataRelativa(c.inicio)} às {c.inicio.slice(11, 16)} · {c.local}</>;
  }
  const prazo = textoDePrazo(negocio);
  if (prazo) return <>{prazo}</>;
  return <>{textoDoValor(negocio, propostaDoNegocio(negocio, parametros))}</>;
}

function FaixaBloqueio({ b }: { readonly b: Bloqueio }) {
  return (
    <div className="mt-1.5 rounded-xl bg-texto/8 px-2.5 py-1.5 text-xs">
      <p className="flex items-center gap-1 font-semibold"><Lock size={12} aria-hidden /> {b.motivo}</p>
      <p className="text-texto-suave">Previsão {dataRelativa(b.previsao)}{b.proximaAcao ? ` · ${b.proximaAcao}` : ''}</p>
    </div>
  );
}

const SETA = 'flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] text-texto-suave hover:bg-borda/60 hover:text-texto';

/** Recuar e Avançar uma etapa, como no app da equipe (só quando a mudança é permitida). */
function Setas({ negocio, autor }: { readonly negocio: Negocio; readonly autor: string }) {
  const antes = etapaVizinha(negocio, 'recuar');
  const depois = etapaVizinha(negocio, 'avancar');
  if (!antes && !depois) return null;
  return (
    <div className="mt-2 flex items-center justify-between border-t border-borda/70 pt-1.5">
      {antes ? <button type="button" className={SETA} title={`Voltar para ${ROTULO_ETAPA[antes]}`} onClick={() => irPara(negocio.id, antes, autor)}><ChevronLeft size={12} aria-hidden /> Recuar</button> : <span />}
      {depois ? <button type="button" className={SETA} title={`Avançar para ${ROTULO_ETAPA[depois]}`} onClick={() => irPara(negocio.id, depois, autor)}>Avançar <ChevronRight size={12} aria-hidden /></button> : null}
    </div>
  );
}

function borda(bloqueado: boolean, alerta: boolean): string {
  if (alerta) return 'ring-2 ring-erro/40';
  return bloqueado ? 'outline-2 outline-dashed outline-chumbo/40' : '';
}

/** Nome do cliente: abre o negócio e guarda de onde veio (para o "←" voltar ao mesmo lugar). */
function NomeDoCartao({ id, para, nome }: { readonly id: string; readonly para: string | undefined; readonly nome: string }) {
  const { pathname, search } = useLocation();
  return <Link to={para ?? `/comercial/negocios/${id}`} state={{ de: `${pathname}${search}` }} className="block text-sm font-semibold leading-snug hover:text-primaria">{nome}</Link>;
}

interface Props {
  readonly negocio: Negocio;
  readonly cliente: Cliente | undefined;
  readonly autor: string;
  /** Para onde o nome do cliente leva; padrão, a tela do negócio. */
  readonly abrir?: string | undefined;
  /** Card no ar sobre a própria coluna: sai do lugar antigo enquanto o espaço mostra onde cai. */
  readonly escondido?: boolean | undefined;
}

/** Card do funil, arrastável quando está dentro de um QuadroArrastavel com permissão. */
export function CartaoNegocio(props: Props) {
  const { prender, props: doArraste, arrastando, pousou } = useCartaoArrastavel(props.negocio.id);
  const estado = props.escondido === true ? 'hidden' : arrastando ? 'cartao-origem' : pousou ? 'cartao-pousou' : '';
  return (
    <article ref={prender} {...doArraste} data-cartao={props.negocio.id} className={`cartao-funil clay cursor-grab rounded-[1.25rem] p-3.5 outline-none active:cursor-grabbing ${estado} ${borda(props.negocio.bloqueio !== undefined, alertaDoNegocio(props.negocio, agoraNaLoja()) !== null)}`}>
      <CorpoDoCartao {...props} />
    </article>
  );
}

/** O mesmo card, solto, para flutuar sob o dedo ou o ponteiro enquanto é arrastado. */
export function CartaoFlutuante(props: Props) {
  return (
    <article className={`clay rounded-[1.25rem] p-3.5 ${borda(props.negocio.bloqueio !== undefined, alertaDoNegocio(props.negocio, agoraNaLoja()) !== null)}`}>
      <CorpoDoCartao {...props} />
    </article>
  );
}

function CorpoDoCartao({ negocio, cliente, autor, abrir }: Props) {
  const agora = agoraNaLoja();
  const alerta = alertaDoNegocio(negocio, agora);
  const acao = acaoPrincipal(negocio, agora);
  const nome = cliente?.nome ?? negocio.titulo;
  const resp = responsavelDaEtapa(negocio, useComercial().config.responsaveis);
  const quem = compromissoDaEtapa(negocio)?.responsavel || resp.nome;
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <SeletorStatus negocio={negocio} nomeCliente={nome} autor={autor} />
        <MenuCartao negocio={negocio} nomeCliente={nome} autor={autor} />
      </div>
      <p className="mt-1.5 font-mono text-[10px] text-texto-suave">{codigoDoNegocio(negocio)}</p>
      <NomeDoCartao id={negocio.id} para={abrir} nome={nome} />
      <p className="mt-0.5 flex items-center gap-1 text-xs text-texto-suave"><Detalhe negocio={negocio} /></p>
      <p className={`mt-0.5 flex items-center gap-1 text-xs ${quem ? 'text-texto-suave' : 'font-medium text-alerta'}`}><UserRound size={12} aria-hidden /> {textoResponsavel({ ...resp, nome: quem })}</p>
      {negocio.arquiteto ? <p className="mt-0.5 flex items-center gap-1 text-xs text-texto-suave"><Compass size={12} aria-hidden /> {negocio.arquiteto}</p> : null}
      {negocio.bloqueio ? <FaixaBloqueio b={negocio.bloqueio} /> : null}
      {alerta ? <p className="mt-1.5 text-xs font-semibold text-erro">{textoDoAlerta(alerta)}</p> : null}
      {acao ? <BotaoAcao negocio={negocio} acao={acao} nomeCliente={nome} autor={autor} /> : null}
      <Setas negocio={negocio} autor={autor} />
    </>
  );
}
