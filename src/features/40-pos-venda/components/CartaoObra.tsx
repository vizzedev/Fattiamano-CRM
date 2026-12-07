/**
 * DMC:    FTT-40-10-20-400A
 * Título: Pós-venda › Funil › Cartão da obra, no mesmo desenho do cartão do funil comercial
 * BREX:   FTT-00-00-00-022A
 *
 * Situação da etapa no alto, código no hover, cliente, tipo e valor, selos com ícone, quem cuida e
 * o botão do próximo passo. Clique em qualquer parte abre a obra; arrastável dentro do quadro.
 */
import type { KeyboardEvent, MouseEvent, ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CalendarDays, Compass } from 'lucide-react';
import { acabouDeArrastar, Avatar, useCartaoArrastavel } from '@/features/30-comercial';
import { brlCurto, data } from '@/lib/formato';
import { parada } from '../logic';
import { PROXIMO_PASSO_POS, RESPONSAVEL_ETAPA_POS, SLA_ETAPA_POS, type Obra } from '../schemas';
import { quemCuida, situacaoDaObra, TOM_SITUACAO, dataDaEtapa } from './situacao';

function Selo({ icone, texto, titulo, tom = '' }: { readonly icone: ReactNode; readonly texto: string; readonly titulo: string; readonly tom?: string }) {
  return <span title={titulo} className={`inline-flex max-w-[9rem] min-w-0 items-center gap-1 tabular-nums [&>svg]:shrink-0 ${tom}`}>{icone}<span className="sr-only">{titulo}: </span><span className="truncate">{texto}</span></span>;
}

function Selos({ obra }: { readonly obra: Obra }) {
  const quando = dataDaEtapa(obra);
  return (
    <>
      {quando ? <Selo icone={<CalendarDays size={13} aria-hidden />} texto={data(quando.data).slice(0, 5)} titulo={`${quando.rotulo} ${data(quando.data)}`} /> : null}
      {obra.arquiteto ? <Selo icone={<Compass size={13} aria-hidden />} texto={obra.arquiteto} titulo={`Arquiteto: ${obra.arquiteto}`} /> : null}
      {parada(obra) ? <Selo icone={<AlertTriangle size={13} aria-hidden />} texto={`${obra.diasNaEtapa}d parada`} titulo={`Parada há ${obra.diasNaEtapa} dias; o prazo da etapa é ${SLA_ETAPA_POS[obra.etapa]} dias`} tom="font-semibold text-erro" /> : null}
    </>
  );
}

const INTERATIVO = 'a, button, select, input, textarea';

function useAbrir(id: string) {
  const navegar = useNavigate();
  const { pathname, search } = useLocation();
  const destino = `/pos-venda/obras/${id}`;
  const estado = { de: `${pathname}${search}` };
  const ir = () => void navegar(destino, { state: estado });
  const aoClicar = (e: MouseEvent<HTMLElement>) => {
    const alvo = e.target instanceof Element ? e.target : null;
    if (!alvo || alvo.closest(INTERATIVO) || acabouDeArrastar() || window.getSelection()?.toString()) return;
    ir();
  };
  const aoTeclar = (e: KeyboardEvent<HTMLElement>) => { if (e.key === 'Enter' && e.target === e.currentTarget) ir(); };
  return { destino, estado, aoClicar, aoTeclar };
}

interface PropsCorpo { readonly obra: Obra; readonly avancar?: (id: string) => void; readonly para?: { readonly destino: string; readonly estado: { readonly de: string } } }

function Corpo({ obra, avancar, para }: PropsCorpo) {
  const s = situacaoDaObra(obra);
  const passo = PROXIMO_PASSO_POS[obra.etapa];
  const quem = quemCuida(obra);
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${TOM_SITUACAO[s.tom]}`}><span aria-hidden className="size-1.5 rounded-full bg-current" />{s.texto}</span>
        <span className="font-mono text-[10px] text-texto-suave opacity-0 transition-opacity duration-200 group-focus-within/cartao:opacity-100 group-hover/cartao:opacity-100">{obra.codigo}</span>
      </div>
      <h3 className="mt-2.5 text-[15px] leading-snug font-semibold tracking-[-0.01em] text-texto">
        {para ? <Link to={para.destino} state={para.estado} tabIndex={-1} className="hover:text-primaria">{obra.cliente}</Link> : obra.cliente}
      </h3>
      <p className="mt-0.5 truncate text-xs text-texto-suave">Planejados · {brlCurto(obra.valorContrato)}</p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-texto-suave"><Selos obra={obra} /></span>
        <Avatar nome={quem} descricao={`${quem} · ${RESPONSAVEL_ETAPA_POS[obra.etapa]}`} />
      </div>
      {passo ? (
        <button type="button" onClick={() => avancar?.(obra.id)} className="mt-3 flex w-full items-center justify-between gap-2 rounded-xl bg-primaria-suave px-3 py-2 text-left text-[13px] font-semibold text-primaria-escura transition-colors hover:bg-primaria hover:text-white active:translate-y-px">
          {passo}<ArrowRight size={14} aria-hidden className="shrink-0" />
        </button>
      ) : null}
    </>
  );
}

const borda = (o: Obra): string => (parada(o) ? 'ring-2 ring-erro/40' : '');

/** Cartão no quadro: arrastável quando o quadro permite. */
export function CartaoObra({ obra, avancar, escondido = false }: { readonly obra: Obra; readonly avancar: (id: string) => void; readonly escondido?: boolean }) {
  const { prender, props, estado } = useCartaoArrastavel(obra.id);
  const abrir = useAbrir(obra.id);
  return (
    <article ref={prender} {...props} data-cartao={obra.id} tabIndex={0} onClick={abrir.aoClicar} onKeyDown={(e) => { abrir.aoTeclar(e); props.onKeyDown?.(e); }}
      className={`cartao-funil group/cartao clay cursor-pointer rounded-[1.25rem] p-3.5 outline-none ${escondido ? 'hidden' : estado} ${borda(obra)}`}>
      <Corpo obra={obra} avancar={avancar} para={abrir} />
    </article>
  );
}

/** O mesmo cartão, solto, sob o ponteiro enquanto é arrastado. */
export function CartaoObraFlutuante({ obra }: { readonly obra: Obra }) {
  return <article className={`clay rounded-[1.25rem] p-3.5 ${borda(obra)}`}><Corpo obra={obra} /></article>;
}
