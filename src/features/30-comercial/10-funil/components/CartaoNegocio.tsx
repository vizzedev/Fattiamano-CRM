/**
 * DMC:    FTT-30-10-10-400A
 * Título: Comercial › Funil › Cartão do negócio
 * BREX:   FTT-00-00-00-022A
 */
import type { MouseEvent, KeyboardEvent, ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, CalendarDays, Compass, Hourglass, Lock, RotateCcw } from 'lucide-react';
import { brlCurto, dataRelativa, agoraNaLoja } from '@/lib/formato';
import { codigoDoNegocio } from '../../00-base/funis';
import { compromissoDaEtapa, PENDENTES, responsavelDaEtapa, textoResponsavel } from '../../00-base/etapas';
import { alertaDoNegocio, textoDoAlerta } from '../../00-base/logic';
import { acaoPrincipal } from '../../00-base/proxima-acao';
import type { Bloqueio, Cliente, Negocio } from '../../00-base/schemas';
import { useComercial } from '../../00-base/store';
import { Avatar } from '../../00-base/components/Avatar';
import { propostaDoNegocio } from '../../30-negociacao/doNegocio';
import { diaCurto, tempoCurto } from '../logic';
import { acabouDeArrastar, useCartaoArrastavel } from './Arraste';
import { BotaoAcao } from './BotaoAcao';
import { MenuCartao } from './MenuCartao';
import { ChipStatus } from './SeletorStatus';
import { useAlteraNegocio } from '../../00-base/edicao';

/** Uma informação curta do card: ícone + texto, com a frase completa no título. */
function Selo({ icone, texto, titulo, tom = '' }: { readonly icone: ReactNode; readonly texto: string; readonly titulo: string; readonly tom?: string | undefined }) {
  return <span title={titulo} className={`inline-flex max-w-[9rem] min-w-0 items-center gap-1 tabular-nums [&>svg]:shrink-0 ${tom}`}>{icone}<span className="sr-only">{titulo}: </span><span className="truncate">{texto}</span></span>;
}

interface DadosSelo {
  readonly chave: string;
  readonly icone: ReactNode;
  readonly texto: string;
  readonly titulo: string;
  readonly tom?: string;
}

/** Compromisso pendente da etapa: "amanhã 10:00". */
function seloCompromisso(n: Negocio, hoje: string): DadosSelo | null {
  const c = compromissoDaEtapa(n);
  if (!c || c.inicio === '' || !PENDENTES.has(c.status)) return null;
  const hora = c.inicio.slice(11, 16);
  return { chave: 'agenda', icone: <CalendarDays size={13} aria-hidden />, texto: `${diaCurto(c.inicio, hoje)} ${hora}`, titulo: `${dataRelativa(c.inicio)} às ${hora} · ${c.local}` };
}

/** Prazo da etapa: entrega do projeto ou quando retomar a nutrição ("9d", "2m"). */
function seloPrazo(n: Negocio, hoje: string): DadosSelo | null {
  if (n.etapa === 'projeto' && n.prazoProjeto && n.status !== 'pronto') {
    return { chave: 'prazo', icone: <Hourglass size={13} aria-hidden />, texto: tempoCurto(n.prazoProjeto, hoje), titulo: `Entrega do projeto ${dataRelativa(n.prazoProjeto)}` };
  }
  if (n.etapa === 'nutricao' && n.retomarEm) {
    return { chave: 'prazo', icone: <RotateCcw size={13} aria-hidden />, texto: tempoCurto(n.retomarEm, hoje), titulo: `Retomar ${dataRelativa(n.retomarEm)}` };
  }
  return null;
}

function seloAlerta(n: Negocio): DadosSelo | null {
  const a = alertaDoNegocio(n, agoraNaLoja());
  if (!a) return null;
  return { chave: 'alerta', icone: <AlertTriangle size={13} aria-hidden />, texto: a.tipo === 'parado' ? `${a.dias}d parado` : 'atenção', titulo: textoDoAlerta(a), tom: 'font-semibold text-erro' };
}

/** Compromisso, prazo, arquiteto e alerta, em selos com ícone. */
function Selos({ negocio, hoje }: { readonly negocio: Negocio; readonly hoje: string }) {
  const arquiteto: DadosSelo | null = negocio.arquiteto ? { chave: 'arq', icone: <Compass size={13} aria-hidden />, texto: negocio.arquiteto, titulo: `Arquiteto: ${negocio.arquiteto}` } : null;
  const selos = [seloCompromisso(negocio, hoje), seloPrazo(negocio, hoje), arquiteto, seloAlerta(negocio)].filter((x) => x !== null);
  return <>{selos.map((x) => <Selo key={x.chave} icone={x.icone} texto={x.texto} titulo={x.titulo} tom={x.tom} />)}</>;
}

/** Quem cuida da etapa, como avatar com iniciais (tracejado quando falta definir). */
function QuemCuida({ negocio }: { readonly negocio: Negocio }) {
  const resp = responsavelDaEtapa(negocio, useComercial().config.responsaveis);
  const nome = compromissoDaEtapa(negocio)?.responsavel || resp.nome;
  return <Avatar nome={nome} descricao={textoResponsavel({ ...resp, nome })} />;
}

function FaixaBloqueio({ b }: { readonly b: Bloqueio }) {
  return (
    <p title={`Previsão ${dataRelativa(b.previsao)}${b.proximaAcao ? ` · ${b.proximaAcao}` : ''}`} className="mt-2.5 flex items-start gap-1.5 rounded-xl bg-texto/6 px-2.5 py-1.5 text-xs leading-snug text-texto-suave">
      <Lock size={12} aria-hidden className="mt-0.5 shrink-0" /> <span className="line-clamp-2">{b.motivo}</span>
    </p>
  );
}

function borda(bloqueado: boolean, alerta: boolean): string {
  if (alerta) return 'ring-2 ring-erro/40';
  return bloqueado ? 'outline-2 outline-dashed outline-chumbo/40' : '';
}

/** Valor curto: tipo e, se já tem proposta, o valor (o do contrato quando houver). */
function useValor(n: Negocio): string {
  const p = propostaDoNegocio(n, useComercial().config.parametros);
  const tipo = n.tipo === 'soltos' ? 'Móveis soltos' : 'Planejados';
  return p ? `${tipo} · ${brlCurto(n.contrato ? p.totalCliente : p.negociado)}` : tipo;
}

interface Props {
  readonly negocio: Negocio;
  readonly cliente: Cliente | undefined;
  readonly autor: string;
  /** Para onde o card leva; padrão, a tela do negócio. */
  readonly abrir?: string | undefined;
  /** Card no ar sobre a própria coluna: sai do lugar antigo enquanto o espaço mostra onde cai. */
  readonly escondido?: boolean | undefined;
}

const INTERATIVO = 'a, button, select, input, textarea, [role="menu"], [role="dialog"]';

/** Clique em qualquer parte do card abre o negócio (menos nos botões e logo depois de arrastar). */
function useAbrirCard(id: string, para: string | undefined) {
  const navegar = useNavigate();
  const { pathname, search } = useLocation();
  const destino = para ?? `/comercial/negocios/${id}`;
  const ir = () => void navegar(destino, { state: { de: `${pathname}${search}` } });
  const aoClicar = (e: MouseEvent<HTMLElement>) => {
    const alvo = e.target instanceof Element ? e.target : null;
    if (!alvo || !e.currentTarget.contains(alvo) || alvo.closest(INTERATIVO) || acabouDeArrastar()) return;
    if (window.getSelection()?.toString()) return;
    ir();
  };
  const aoTeclar = (e: KeyboardEvent<HTMLElement>) => { if (e.key === 'Enter' && e.target === e.currentTarget) ir(); };
  return { destino, aoClicar, aoTeclar };
}

/** Card do funil, arrastável quando está dentro de um QuadroArrastavel com permissão. */
export function CartaoNegocio(props: Props) {
  const { prender, props: doArraste, estado } = useCartaoArrastavel(props.negocio.id);
  const abrir = useAbrirCard(props.negocio.id, props.abrir);
  const classe = props.escondido === true ? 'hidden' : estado;
  return (
    <article ref={prender} {...doArraste} data-cartao={props.negocio.id} onClick={abrir.aoClicar} onKeyDown={(e) => { abrir.aoTeclar(e); doArraste.onKeyDown?.(e); }}
      className={`cartao-funil group/cartao clay cursor-pointer rounded-[1.25rem] p-3.5 outline-none ${classe} ${borda(props.negocio.bloqueio !== undefined, alertaDoNegocio(props.negocio, agoraNaLoja()) !== null)}`}>
      <CorpoDoCartao {...props} para={abrir.destino} />
    </article>
  );
}

/** O mesmo card, solto, para flutuar sob o dedo ou o ponteiro enquanto é arrastado. */
export function CartaoFlutuante(props: Props) {
  return (
    <article className={`clay rounded-[1.25rem] p-3.5 ${borda(props.negocio.bloqueio !== undefined, alertaDoNegocio(props.negocio, agoraNaLoja()) !== null)}`}>
      <CorpoDoCartao {...props} para={undefined} />
    </article>
  );
}

function CorpoDoCartao({ negocio, cliente, autor, para }: Props & { readonly para: string | undefined }) {
  const altera = useAlteraNegocio()(negocio);
  const agora = agoraNaLoja();
  const acao = acaoPrincipal(negocio, agora);
  const nome = cliente?.nome ?? negocio.titulo;
  const valor = useValor(negocio);
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <ChipStatus negocio={negocio} />
        <span className="flex items-center gap-1">
          <span className="font-mono text-[10px] text-texto-suave opacity-0 transition-opacity duration-200 group-focus-within/cartao:opacity-100 group-hover/cartao:opacity-100">{codigoDoNegocio(negocio)}</span>
          {altera ? <MenuCartao negocio={negocio} nomeCliente={nome} autor={autor} /> : null}
        </span>
      </div>
      <h3 className="mt-2.5 text-[15px] leading-snug font-semibold tracking-[-0.01em] text-texto">
        {para ? <Link to={para} tabIndex={-1} className="hover:text-primaria">{nome}</Link> : nome}
      </h3>
      <p className="mt-0.5 truncate text-xs text-texto-suave">{valor}</p>
      {negocio.bloqueio ? <FaixaBloqueio b={negocio.bloqueio} /> : null}
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-texto-suave"><Selos negocio={negocio} hoje={agora} /></span>
        <QuemCuida negocio={negocio} />
      </div>
      {acao && altera ? <BotaoAcao negocio={negocio} acao={acao} nomeCliente={nome} autor={autor} variante="suave" /> : null}
    </>
  );
}
