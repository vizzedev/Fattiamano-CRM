/**
 * DMC:    FTT-00-20-30-400A
 * Título: Núcleo › Layout › Menu lateral em mães e filhas (filhas abrem ao passar o mouse ou ao tocar)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { pertence, type MaeMenu, type SecaoMenu } from '../menu';

interface PropsMae {
  readonly m: MaeMenu;
  readonly caminho: string;
  readonly recolhido: boolean;
  readonly aberta: boolean;
  readonly abrir: (id: string | null) => void;
}

const ESTILO_ITEM = 'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left whitespace-nowrap transition-colors';

function Rotulo({ m, ativa, recolhido }: { readonly m: MaeMenu; readonly ativa: boolean; readonly recolhido: boolean }) {
  if (recolhido) return <span className="sr-only">{m.rotulo}</span>;
  return (
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="text-sm font-medium">{m.rotulo}</span>
      <span className={`truncate text-[11px] ${ativa ? 'text-white/85' : 'text-texto-suave'}`}>{m.subtitulo}</span>
    </span>
  );
}

function Filha({ f, caminho, fechar }: { readonly f: SecaoMenu; readonly caminho: string; readonly fechar: () => void }) {
  const ativa = pertence(f, caminho);
  const Icone = f.icone;
  return (
    <NavLink to={f.rota} onClick={fechar} aria-current={ativa ? 'page' : undefined} className={`flex items-start gap-2.5 rounded-lg px-2.5 py-2 ${ativa ? 'bg-primaria/10 text-primaria' : 'hover:bg-borda/50'}`}>
      <Icone size={16} aria-hidden className="mt-0.5 shrink-0" />
      <span className="flex min-w-0 flex-col">
        <span className="text-sm font-medium">{f.rotulo}</span>
        <span className="text-[11px] text-texto-suave">{f.subtitulo}</span>
      </span>
    </NavLink>
  );
}

function Mae({ m, caminho, recolhido, aberta, abrir }: PropsMae) {
  const ativa = m.filhas.some((f) => pertence(f, caminho));
  const Icone = m.icone;
  const cor = ativa ? 'bg-primaria text-white shadow-sm' : 'text-texto hover:bg-borda/50';
  const unica = m.filhas.length === 1 ? m.filhas[0] : undefined;
  if (unica) {
    return (
      <NavLink to={unica.rota} title={recolhido ? m.rotulo : undefined} aria-current={ativa ? 'page' : undefined} className={`${ESTILO_ITEM} ${cor}`}>
        <Icone size={20} aria-hidden className="shrink-0" /><Rotulo m={m} ativa={ativa} recolhido={recolhido} />
      </NavLink>
    );
  }
  return (
    <div className="relative" onMouseEnter={() => abrir(m.id)} onMouseLeave={() => abrir(null)} onKeyDown={(e) => { if (e.key === 'Escape') abrir(null); }}>
      <button type="button" aria-expanded={aberta} aria-haspopup="true" title={recolhido ? m.rotulo : undefined} onClick={() => abrir(aberta ? null : m.id)} className={`${ESTILO_ITEM} ${cor}`}>
        <Icone size={20} aria-hidden className="shrink-0" /><Rotulo m={m} ativa={ativa} recolhido={recolhido} />
        {recolhido ? null : <ChevronRight size={14} aria-hidden className="hidden shrink-0 opacity-60 md:block" />}
      </button>
      {aberta ? (
        <div className="absolute top-full left-0 z-30 pt-1 md:top-0 md:left-full md:pt-0 md:pl-2">
          <div role="menu" aria-label={m.rotulo} className="flex w-64 flex-col gap-0.5 rounded-xl border border-borda bg-superficie p-2 shadow-lg">
            <p className="px-2.5 pt-1 pb-1.5 text-[11px] font-semibold tracking-wider text-texto-suave uppercase">{m.rotulo}</p>
            {m.filhas.map((f) => <Filha key={f.rota} f={f} caminho={caminho} fechar={() => abrir(null)} />)}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function MenuMaes({ maes, caminho, recolhido }: { readonly maes: readonly MaeMenu[]; readonly caminho: string; readonly recolhido: boolean }) {
  const [aberta, setAberta] = useState<string | null>(null);
  return (
    <nav aria-label="Menu principal" className="flex flex-wrap gap-1 px-3 pb-3 md:flex-col md:flex-nowrap">
      {!recolhido ? <p className="hidden px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wider text-texto-suave uppercase md:block">Áreas</p> : null}
      {maes.map((m) => <Mae key={m.id} m={m} caminho={caminho} recolhido={recolhido} aberta={aberta === m.id} abrir={setAberta} />)}
    </nav>
  );
}
