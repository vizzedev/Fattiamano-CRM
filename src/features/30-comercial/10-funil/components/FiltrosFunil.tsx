/**
 * DMC:    FTT-30-10-20-400A
 * Título: Comercial › Funil › Barra do funil (carteira, bloqueios) e linha de filtros (pessoas, visão, funil e novo lead)
 * BREX:   FTT-00-00-00-022A
 */
import type { ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { brl } from '@/lib/formato';
import { useContagem } from '@/lib/useContagem';
import { FUNIS, ROTULO_FUNIL, type Funil } from '../../00-base/funis';
import type { Visao } from '../logic';
import { Segmentado } from './Segmentado';

export type { Visao };

interface Props {
  readonly carteira: number;
  readonly bloqueados: number;
}

export function BarraFunil({ carteira, bloqueados }: Props) {
  const contando = useContagem(carteira);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="leading-tight">
        <span className="block text-[11px] tracking-wide text-texto-suave uppercase">Em carteira</span>
        {/* O leitor de tela lê só o total; os números subindo são só para a vista. */}
        <strong className="tabular-nums"><span className="sr-only">{brl(carteira)}</span><span aria-hidden>{brl(contando)}</span></strong>
      </p>
      {bloqueados > 0 ? <span className="flex h-8 items-center gap-1.5 rounded-full bg-alerta/15 px-3 text-sm font-semibold text-alerta" title="Cards bloqueados"><Lock size={14} aria-hidden /> {bloqueados} bloqueado{bloqueados > 1 ? 's' : ''}</span> : null}
    </div>
  );
}

const SELECT = 'clay h-10 rounded-xl pr-8 pl-3 text-sm font-medium text-texto';

/** Escolha do funil (planejados, soltos...). */
export function SeletorFunil({ funil, setFunil }: { readonly funil: Funil; readonly setFunil: (f: Funil) => void }) {
  return (
    <select aria-label="Funil" value={funil} onChange={(e) => { const f = FUNIS.find((x) => x === e.currentTarget.value); if (f) setFunil(f); }} className={SELECT}>
      {FUNIS.map((f) => <option key={f} value={f}>{ROTULO_FUNIL[f]}</option>)}
    </select>
  );
}

/** Kanban (ou colunas por status, no workspace) ou tabela. */
export function SeletorVisao({ visao, setVisao, rotuloQuadro }: { readonly visao: Visao; readonly setVisao: (v: Visao) => void; readonly rotuloQuadro: string }) {
  return <Segmentado rotulo="Visão" tom="neutro" valor={visao} mudar={setVisao} opcoes={[{ valor: 'kanban', rotulo: rotuloQuadro }, { valor: 'tabela', rotulo: 'Tabela' }]} />;
}

/** Linha dos filtros: pessoas, visão e funil lado a lado; à direita, sozinho, o novo lead. */
export function LinhaDeFiltros({ children, direita }: { readonly children: ReactNode; readonly direita?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {children}
      {direita ? <div className="ml-auto">{direita}</div> : null}
    </div>
  );
}
