/**
 * DMC:    FTT-30-10-20-400A
 * Título: Comercial › Funil › Barra do funil (carteira, bloqueios, novo lead) e linha de filtros (pessoas, visão, funil)
 * BREX:   FTT-00-00-00-022A
 */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Plus } from 'lucide-react';
import { Botao } from '@/components/ui';
import { brl } from '@/lib/formato';
import { FUNIS, ROTULO_FUNIL, type Funil } from '../../00-base/funis';
import type { Visao } from '../logic';
import { Segmentado } from './Segmentado';

export type { Visao };

interface Props {
  readonly carteira: number;
  readonly bloqueados: number;
  /** Sem "editar" no funil, o botão de novo lead some. */
  readonly podeCriar: boolean;
}

export function BarraFunil({ carteira, bloqueados, podeCriar }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <p className="mr-auto leading-tight"><span className="block text-[11px] tracking-wide text-texto-suave uppercase">Em carteira</span><strong className="tabular-nums">{brl(carteira)}</strong></p>
      {bloqueados > 0 ? <span className="flex h-10 items-center gap-1.5 rounded-full bg-alerta/15 px-3 text-sm font-semibold text-alerta" title="Cards bloqueados"><Lock size={14} aria-hidden /> {bloqueados} bloqueado{bloqueados > 1 ? 's' : ''}</span> : null}
      {podeCriar ? <Link to="/comercial/novo-lead"><Botao><Plus size={16} aria-hidden /> Novo lead</Botao></Link> : null}
    </div>
  );
}

const SELECT = 'clay h-10 rounded-xl px-3 text-sm font-medium text-texto';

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
  return <Segmentado rotulo="Visão" tom="ceu" valor={visao} mudar={setVisao} opcoes={[{ valor: 'kanban', rotulo: rotuloQuadro }, { valor: 'tabela', rotulo: 'Tabela' }]} />;
}

interface PropsPessoas {
  readonly pessoa: string;
  readonly setPessoa: (v: string) => void;
  readonly pessoas: readonly string[];
  readonly travado: boolean;
  /** Texto da opção quando a pessoa não escolhe (vendedor e projetista). */
  readonly rotuloTravado?: string;
}

export function FiltroPessoas({ pessoa, setPessoa, pessoas, travado, rotuloTravado = '' }: PropsPessoas) {
  const opcoes = travado ? [{ valor: pessoa, rotulo: rotuloTravado || pessoa }] : [{ valor: '', rotulo: 'Todos' }, ...pessoas.map((p) => ({ valor: p, rotulo: p }))];
  return <Segmentado rotulo="Pessoas no funil" valor={pessoa} mudar={setPessoa} opcoes={opcoes} travado={travado} />;
}

/** Linha dos filtros: pessoas à esquerda; visão e funil à direita, na mesma altura. */
export function LinhaDeFiltros({ pessoas, children }: { readonly pessoas: ReactNode; readonly children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <div className="min-w-0 max-w-full flex-1 basis-80">{pessoas}</div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}
