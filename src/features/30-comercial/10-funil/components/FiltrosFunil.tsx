/**
 * DMC:    FTT-30-10-20-400A
 * Título: Comercial › Funil › Barra do pipeline (carteira, bloqueios, Kanban ou Tabela, funil, pessoas)
 * BREX:   FTT-00-00-00-022A
 */
import { Link } from 'react-router-dom';
import { Lock, Plus } from 'lucide-react';
import { Botao } from '@/components/ui';
import { brl } from '@/lib/formato';
import { FUNIS, ROTULO_FUNIL, type Funil } from '../../00-base/funis';

export type Visao = 'kanban' | 'tabela';

interface Props {
  readonly visao: Visao;
  readonly setVisao: (v: Visao) => void;
  readonly funil: Funil;
  readonly setFunil: (f: Funil) => void;
  readonly carteira: number;
  readonly bloqueados: number;
}

const SELECT = 'h-10 rounded-lg border border-borda bg-superficie px-3 text-sm font-medium text-texto';

export function BarraFunil({ visao, setVisao, funil, setFunil, carteira, bloqueados }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <p className="mr-auto leading-tight"><span className="block text-[11px] tracking-wide text-texto-suave uppercase">Em carteira</span><strong className="tabular-nums">{brl(carteira)}</strong></p>
      {bloqueados > 0 ? <span className="flex h-10 items-center gap-1.5 rounded-lg border border-alerta/40 bg-alerta/10 px-3 text-sm font-semibold text-alerta" title="Cards bloqueados"><Lock size={14} aria-hidden /> {bloqueados} bloqueado{bloqueados > 1 ? 's' : ''}</span> : null}
      <select aria-label="Visão" value={visao} onChange={(e) => setVisao(e.currentTarget.value === 'tabela' ? 'tabela' : 'kanban')} className={SELECT}>
        <option value="kanban">Kanban</option>
        <option value="tabela">Tabela</option>
      </select>
      <select aria-label="Funil" value={funil} onChange={(e) => { const f = FUNIS.find((x) => x === e.currentTarget.value); if (f) setFunil(f); }} className={SELECT}>
        {FUNIS.map((f) => <option key={f} value={f}>{ROTULO_FUNIL[f]}</option>)}
      </select>
      <Link to="/comercial/novo-lead"><Botao><Plus size={16} aria-hidden /> Novo lead</Botao></Link>
    </div>
  );
}

interface PropsPessoas {
  readonly pessoa: string;
  readonly setPessoa: (v: string) => void;
  readonly pessoas: readonly string[];
  readonly travado: boolean;
}

const CHIP = 'rounded-full border px-3 py-1 text-sm';

export function FiltroPessoas({ pessoa, setPessoa, pessoas, travado }: PropsPessoas) {
  const lista = travado ? [pessoa] : ['', ...pessoas];
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-borda bg-superficie px-3 py-2">
      <span className="text-sm text-texto-suave">Pessoas no funil:</span>
      {lista.map((p) => (
        <button key={p || 'todos'} type="button" disabled={travado} aria-pressed={pessoa === p} onClick={() => setPessoa(p)}
          className={`${CHIP} ${pessoa === p ? 'border-primaria bg-primaria-suave font-medium text-primaria-escura' : 'border-borda text-texto-suave hover:text-texto'}`}>
          {p || 'Todos'}
        </button>
      ))}
    </div>
  );
}
