/**
 * DMC:    FTT-30-10-15-400A
 * Título: Comercial › Funil › Coluna da etapa (cabeçalho que abre o workspace, SLA, cards)
 * BREX:   FTT-00-00-00-022A
 */
import type { CSSProperties, MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Clock, UserRound, Zap } from 'lucide-react';
import { usePaginacaoLocal } from '@/lib/usePaginacao';
import { MostrarMais } from '@/components/ui';
import { ROTULO_PAPEL_ETAPA } from '../../00-base/etapas';
import { AUTOMACAO_ETAPA, SLA_ETAPA } from '../../00-base/funis';
import { ROTULO_ETAPA, type Cliente, type Etapa, type Negocio, type PapelDeEtapa } from '../../00-base/schemas';
import { clienteDe } from '../../00-base/store';
import { AvisoDeRecusa, classeDoAlvo, ListaComEspaco, useColunaAlvo } from './Arraste';
import { CartaoNegocio } from './CartaoNegocio';
import { ContadorRolante } from './ContadorRolante';

/** Cartões desenhados por coluna antes do "Mostrar mais": coluna cheia não pesa na abertura do funil. */
const CARTOES_POR_VEZ = 20;

export type Pastel = 'lilas' | 'ceu' | 'pessego' | 'menta' | 'coral' | 'areia';

/** Cor de cada coluna, no estilo clay: fundo pastel claro e cabeçalho em pílula do mesmo tom. */
export const PASTEL_ETAPA: Readonly<Record<Etapa, Pastel>> = {
  lead: 'lilas', visita: 'ceu', briefing: 'pessego', projeto: 'menta', apresentacao: 'lilas',
  ajustes: 'pessego', negociacao: 'coral', contrato: 'menta', nutricao: 'areia',
};

/** Pílula do cabeçalho: o mesmo desenho no funil e no título do workspace. */
export const PILULA = 'rounded-full shadow-[0_6px_14px_-6px_rgb(56_61_75/0.3),inset_0_2px_3px_rgb(255_255_255/0.6),inset_0_-2px_4px_rgb(56_61_75/0.08)]';

/**
 * Variáveis CSS: --col (ordem da coluna, para a entrada em sequência) e as cores da etapa. Com mouse,
 * a coluna fica neutra e a cor aparece no hover (tokens.css: .coluna-neutra); no toque, sempre colorida.
 */
interface EstiloComVars extends CSSProperties {
  readonly '--col'?: number;
  readonly '--col-cor'?: string;
  readonly '--col-cor-forte'?: string;
}

interface Props {
  readonly numero: number;
  readonly etapa: Etapa;
  readonly papel: PapelDeEtapa;
  readonly negocios: readonly Negocio[];
  readonly clientes: readonly Cliente[];
  readonly autor: string;
  /** Endereço do workspace da etapa (com o contexto do funil). */
  readonly endereco: string;
  /** Abre o workspace a partir da pílula clicada (ela cresce até cobrir a página). */
  readonly abrir: (etapa: Etapa, pilula: HTMLElement) => void;
}

/** Clique simples abre com transição; com Ctrl, Cmd, Shift ou botão do meio, o navegador abre o link. */
function aoClicar(e: MouseEvent<HTMLAnchorElement>, abrir: (pilula: HTMLElement) => void): void {
  if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  abrir(e.currentTarget);
}

export function ColunaFunil({ numero, etapa, papel, negocios, clientes, autor, endereco, abrir }: Props) {
  const idAlvo = `etapa:${etapa}`;
  const { prender, ...alvo } = useColunaAlvo(idAlvo);
  const automacao = AUTOMACAO_ETAPA[etapa];
  const pastel = PASTEL_ETAPA[etapa];
  const { visiveis, restantes, mostrarMais } = usePaginacaoLocal(negocios, CARTOES_POR_VEZ);
  const estilo: EstiloComVars = { '--col': numero - 1, '--col-cor': `var(--clay-${pastel})`, '--col-cor-forte': `var(--clay-${pastel}-forte)` };
  return (
    <div
      ref={prender}
      data-alvo={idAlvo}
      data-coluna={etapa}
      style={estilo}
      className={`coluna-quadro coluna-neutra ${classeDoAlvo(alvo)} relative flex w-68 shrink-0 flex-col gap-2.5 rounded-[1.75rem] p-2.5 shadow-[inset_0_2px_4px_rgb(255_255_255/0.7)]`}
    >
      <h2 className="text-sm font-semibold">
        <Link
          to={endereco}
          onClick={(e) => aoClicar(e, (el) => abrir(etapa, el))}
          title={`Abrir a etapa ${ROTULO_ETAPA[etapa]}`}
          className={`cabeca-etapa flex items-center justify-between gap-2 py-2 pr-2 pl-3 ${PILULA}`}
        >
          <span className="flex min-w-0 items-center gap-1.5"><span className="text-[11px] opacity-60">{numero}</span><span className="truncate">{ROTULO_ETAPA[etapa]}</span></span>
          <span className="flex items-center gap-1">
            <ChevronRight size={14} aria-hidden className="cabeca-etapa-seta opacity-0" />
            <span className="cabeca-etapa-conta flex h-6 min-w-6 items-center justify-center rounded-full bg-superficie/55 px-1.5 text-xs"><ContadorRolante valor={negocios.length} /></span>
          </span>
        </Link>
      </h2>
      <p className="flex items-center gap-x-2.5 px-2 text-[11px] text-texto-suave">
        <span className="flex items-center gap-1" title={`Prazo da etapa: ${SLA_ETAPA[etapa]}`}><Clock size={11} aria-hidden /><span className="sr-only">Prazo:</span> {SLA_ETAPA[etapa]}</span>
        <span className="flex min-w-0 items-center gap-1" title="Quem cuida da etapa"><UserRound size={11} aria-hidden /> <span className="truncate">{ROTULO_PAPEL_ETAPA[papel]}</span></span>
        {automacao ? <span className="ml-auto flex shrink-0 items-center text-primaria-escura" title={automacao}><Zap size={12} aria-hidden /><span className="sr-only">{automacao}</span></span> : null}
      </p>
      <AvisoDeRecusa motivo={alvo.motivo} />
      {negocios.length === 0 && !alvo.emCima ? <p className="px-1 py-4 text-center text-xs text-texto-suave">Arraste um negócio para cá.</p> : null}
      <ListaComEspaco lista={visiveis} alvo={alvo} card={(n, escondido) => <CartaoNegocio negocio={n} cliente={clienteDe(clientes, n.clienteId)} autor={autor} escondido={escondido} />} />
      <MostrarMais restantes={restantes} mostrarMais={mostrarMais} automatico={false} />
    </div>
  );
}
