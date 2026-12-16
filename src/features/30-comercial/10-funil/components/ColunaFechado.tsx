/**
 * DMC:    FTT-30-10-21-400A
 * Título: Comercial › Funil › Coluna "Fechado" (negócios com contrato assinado), recolhida até a pessoa abrir
 * BREX:   FTT-00-00-00-022A
 *
 * Começa como uma faixa estreita com o nome na vertical e o número de negócios; um clique abre a
 * coluna com os cards, outro recolhe. A escolha vale até fechar a aba (sessionStorage), então abrir
 * um negócio e voltar não recolhe de novo. Ninguém solta card aqui: o negócio chega pela assinatura.
 */
import { useState, type CSSProperties } from 'react';
import { ChevronsLeft, ChevronsRight, CircleCheckBig } from 'lucide-react';
import { usePaginacaoLocal } from '@/lib/usePaginacao';
import { MostrarMais } from '@/components/ui';
import type { Cliente, Negocio } from '../../00-base/schemas';
import { clienteDe } from '../../00-base/store';
import { COLUNA_FECHADO } from '../logic';
import { AvisoDeRecusa, classeDoAlvo, ListaComEspaco, useColunaAlvo } from './Arraste';
import { CartaoNegocio } from './CartaoNegocio';
import { ContadorRolante } from './ContadorRolante';
import { PILULA } from './pilula';

const CARTOES_POR_VEZ = 20;
const CHAVE = 'ftt-funil-fechado-aberto';

/** Coluna aberta ou recolhida, lembrada na aba. Começa recolhida. */
export function useFechadoAberto(): readonly [boolean, (aberto: boolean) => void] {
  const [aberto, setAberto] = useState(() => {
    try { return sessionStorage.getItem(CHAVE) === '1'; } catch { return false; }
  });
  const mudar = (valor: boolean) => {
    setAberto(valor);
    try { sessionStorage.setItem(CHAVE, valor ? '1' : '0'); } catch { /* sem armazenamento: só não lembra */ }
  };
  return [aberto, mudar] as const;
}

interface EstiloComVars extends CSSProperties {
  readonly '--col'?: number;
  readonly '--col-cor'?: string;
  readonly '--col-cor-forte'?: string;
}

interface Props {
  /** Ordem da coluna no quadro (para a entrada em sequência). */
  readonly ordem: number;
  readonly negocios: readonly Negocio[];
  readonly clientes: readonly Cliente[];
  readonly autor: string;
  readonly aberto: boolean;
  readonly mudar: (aberto: boolean) => void;
}

export function ColunaFechado({ ordem, negocios, clientes, autor, aberto, mudar }: Props) {
  const { prender, ...alvo } = useColunaAlvo(COLUNA_FECHADO);
  const { visiveis, restantes, mostrarMais } = usePaginacaoLocal(negocios, CARTOES_POR_VEZ);
  const estilo: EstiloComVars = { '--col': ordem, '--col-cor': 'var(--clay-menta)', '--col-cor-forte': 'var(--clay-menta-forte)' };
  const total = negocios.length;
  const rotulo = `${total} ${total === 1 ? 'negócio fechado' : 'negócios fechados'}`;
  return (
    <div
      ref={prender}
      data-alvo={COLUNA_FECHADO}
      data-coluna={COLUNA_FECHADO}
      style={estilo}
      className={`coluna-quadro coluna-neutra coluna-fechado ${classeDoAlvo(alvo)} relative flex shrink-0 flex-col gap-2.5 rounded-[1.75rem] p-2.5 shadow-[inset_0_2px_4px_rgb(255_255_255/0.7)] ${aberto ? 'w-68' : 'w-14'}`}
    >
      {aberto ? (
        <>
          <h2 className="text-sm font-semibold">
            <button type="button" onClick={() => mudar(false)} aria-expanded title="Recolher a coluna Fechado"
              className={`cabeca-etapa flex w-full items-center justify-between gap-2 py-2 pr-2 pl-3 ${PILULA}`}>
              <span className="flex min-w-0 items-center gap-1.5"><CircleCheckBig size={13} aria-hidden className="shrink-0 opacity-70" /><span className="truncate">Fechado</span></span>
              <span className="flex items-center gap-1">
                <ChevronsLeft size={14} aria-hidden className="opacity-60" />
                <span className="cabeca-etapa-conta flex h-6 min-w-6 items-center justify-center rounded-full bg-superficie/55 px-1.5 text-xs"><ContadorRolante valor={total} /></span>
              </span>
            </button>
          </h2>
          <p className="flex items-center gap-1 px-2 text-[11px] text-texto-suave"><CircleCheckBig size={11} aria-hidden /> Contrato assinado</p>
          <AvisoDeRecusa motivo={alvo.motivo} />
          {total === 0 ? <p className="px-1 py-4 text-center text-xs text-texto-suave">Nenhum negócio fechado com estes filtros.</p> : null}
          <ListaComEspaco lista={visiveis} alvo={alvo} card={(n, escondido) => <CartaoNegocio negocio={n} cliente={clienteDe(clientes, n.clienteId)} autor={autor} escondido={escondido} />} />
          <MostrarMais restantes={restantes} mostrarMais={mostrarMais} automatico={false} />
        </>
      ) : (
        <button type="button" onClick={() => mudar(true)} aria-expanded={false} aria-label={`Fechado: ${rotulo}. Mostrar a coluna`} title={`Mostrar os ${rotulo}`}
          className="cabeca-fechado flex flex-1 flex-col items-center rounded-[1.4rem] text-sm font-semibold outline-none">
          <span className={`cabeca-fechado-pilula flex flex-col items-center gap-3 bg-[var(--col-cor-forte)] px-1 py-3 ${PILULA}`}>
            <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-superficie/55 px-1.5 text-xs"><ContadorRolante valor={total} /></span>
            <CircleCheckBig size={14} aria-hidden className="shrink-0 opacity-70" />
            <span className="rotate-180 tracking-wide whitespace-nowrap [writing-mode:vertical-rl]">Fechado</span>
            <ChevronsRight size={14} aria-hidden className="opacity-60" />
          </span>
        </button>
      )}
    </div>
  );
}
