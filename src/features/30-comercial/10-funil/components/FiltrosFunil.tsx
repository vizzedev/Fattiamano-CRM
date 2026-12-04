/**
 * DMC:    FTT-30-10-20-400A
 * Título: Comercial › Funil › Barra do funil (carteira, bloqueios, Kanban ou Tabela, funil, pessoas)
 * BREX:   FTT-00-00-00-022A
 */
import { Link } from 'react-router-dom';
import { Lock, Plus } from 'lucide-react';
import { Botao } from '@/components/ui';
import { brl } from '@/lib/formato';
import { FUNIS, ROTULO_FUNIL, type Funil } from '../../00-base/funis';

import type { Visao } from '../logic';

export type { Visao };

interface Props {
  readonly visao: Visao;
  readonly setVisao: (v: Visao) => void;
  readonly funil: Funil;
  readonly setFunil: (f: Funil) => void;
  readonly carteira: number;
  readonly bloqueados: number;
  /** Sem "editar" no funil, o botão de novo lead some. */
  readonly podeCriar: boolean;
}

const SELECT = 'clay h-10 rounded-full px-4 text-sm font-medium text-texto';

export function BarraFunil({ visao, setVisao, funil, setFunil, carteira, bloqueados, podeCriar }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <p className="mr-auto leading-tight"><span className="block text-[11px] tracking-wide text-texto-suave uppercase">Em carteira</span><strong className="tabular-nums">{brl(carteira)}</strong></p>
      {bloqueados > 0 ? <span className="flex h-10 items-center gap-1.5 rounded-full bg-alerta/15 px-3 text-sm font-semibold text-alerta" title="Cards bloqueados"><Lock size={14} aria-hidden /> {bloqueados} bloqueado{bloqueados > 1 ? 's' : ''}</span> : null}
      <select aria-label="Visão" value={visao} onChange={(e) => setVisao(e.currentTarget.value === 'tabela' ? 'tabela' : 'kanban')} className={SELECT}>
        <option value="kanban">Kanban</option>
        <option value="tabela">Tabela</option>
      </select>
      <select aria-label="Funil" value={funil} onChange={(e) => { const f = FUNIS.find((x) => x === e.currentTarget.value); if (f) setFunil(f); }} className={SELECT}>
        {FUNIS.map((f) => <option key={f} value={f}>{ROTULO_FUNIL[f]}</option>)}
      </select>
      {podeCriar ? <Link to="/comercial/novo-lead"><Botao><Plus size={16} aria-hidden /> Novo lead</Botao></Link> : null}
    </div>
  );
}

interface PropsPessoas {
  readonly pessoa: string;
  readonly setPessoa: (v: string) => void;
  readonly pessoas: readonly string[];
  readonly travado: boolean;
  /** Texto do chip quando a pessoa não escolhe (vendedor e projetista). */
  readonly rotuloTravado?: string;
}

const CHIP = 'rounded-full px-3.5 py-1 text-sm transition-all duration-200';

export function FiltroPessoas({ pessoa, setPessoa, pessoas, travado, rotuloTravado = '' }: PropsPessoas) {
  const lista = travado ? [pessoa] : ['', ...pessoas];
  return (
    <div className="flex flex-wrap items-center gap-2 px-1">
      <span className="text-sm text-texto-suave">Pessoas no funil:</span>
      {lista.map((p) => (
        <button key={p || 'todos'} type="button" disabled={travado} aria-pressed={travado || pessoa === p} onClick={() => setPessoa(p)}
          className={`${CHIP} ${travado || pessoa === p ? 'bg-[var(--clay-menta-forte)] font-medium text-texto shadow-[inset_0_2px_3px_rgb(255_255_255/0.6),0_4px_10px_-4px_rgb(56_61_75/0.3)]' : 'bg-[var(--clay-menta)] text-texto-suave hover:text-texto'}`}>
          {travado ? rotuloTravado || p : p || 'Todos'}
        </button>
      ))}
    </div>
  );
}
