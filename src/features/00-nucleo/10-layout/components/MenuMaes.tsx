/**
 * DMC:    FTT-00-20-30-400A
 * Título: Núcleo › Layout › Menu lateral em mães e filhas (sanfona aberta no clique: filhas surgem empurrando as outras áreas)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { pertence, type MaeMenu, type SecaoMenu } from '../menu';

interface PropsMae {
  readonly m: MaeMenu;
  readonly caminho: string;
  readonly recolhido: boolean;
  readonly aberta: boolean;
  readonly abrir: (id: string | null) => void;
}

const ESTILO_ITEM = 'flex w-full items-center gap-3 rounded-2xl py-2.5 text-left whitespace-nowrap transition-all duration-200';
/** Recolhido, cada ícone fica no meio da coluna; aberto, ícone e texto alinham à esquerda. */
const recuo = (recolhido: boolean) => (recolhido ? 'justify-center px-0' : 'px-3');
/** Recolhido, o menu não reage ao ponteiro; aberto, um leve fundo só indica onde ele está. */
const hoverLeve = (recolhido: boolean) => (recolhido ? '' : 'hover:bg-white/[0.06]');
const LAYOUT_FILHA = { recolhida: 'items-center justify-center px-0', aberta: 'items-start px-3' } as const;
const ICONE_FILHA = { recolhida: 'shrink-0', aberta: 'mt-0.5 shrink-0' } as const;

function Rotulo({ m, ativa, recolhido }: { readonly m: MaeMenu; readonly ativa: boolean; readonly recolhido: boolean }) {
  if (recolhido) return <span className="sr-only">{m.rotulo}</span>;
  return (
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="text-sm font-medium">{m.rotulo}</span>
      <span className={`truncate text-[11px] ${ativa ? 'text-white/85' : 'text-white/55'}`}>{m.subtitulo}</span>
    </span>
  );
}

function Filha({ f, caminho, ordem, aberta, recolhido }: { readonly f: SecaoMenu; readonly caminho: string; readonly ordem: number; readonly aberta: boolean; readonly recolhido: boolean }) {
  const ativa = pertence(f, caminho);
  const Icone = f.icone;
  const modo = recolhido ? 'recolhida' : 'aberta';
  return (
    <NavLink
      to={f.rota}
      tabIndex={aberta ? 0 : -1}
      title={recolhido ? f.rotulo : undefined}
      aria-current={ativa ? 'page' : undefined}
      style={{ transitionDelay: aberta ? `${60 + ordem * 35}ms` : '0ms' }}
      className={`flex gap-2.5 rounded-2xl py-2 transition-all ${LAYOUT_FILHA[modo]} duration-300 ease-out ${aberta ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'} ${ativa ? 'bg-white/12 text-white shadow-[inset_0_2px_5px_rgb(0_0_0/0.25),inset_0_-1px_2px_rgb(255_255_255/0.08)]' : `text-white/85 ${hoverLeve(recolhido)}`}`}
    >
      <Icone size={16} aria-hidden className={ICONE_FILHA[modo]} />
      {recolhido ? <span className="sr-only">{f.rotulo}</span> : (
        <span className="flex min-w-0 flex-col">
          <span className="text-sm font-medium">{f.rotulo}</span>
          <span className="truncate text-[11px] text-white/50">{f.subtitulo}</span>
        </span>
      )}
    </NavLink>
  );
}

/** As filhas, numa gaveta que cresce de altura (empurra as mães de baixo) enquanto cada filha surge. */
function Gaveta({ m, caminho, aberta, recolhido }: Omit<PropsMae, 'abrir'>) {
  return (
    <div id={`filhas-${m.id}`} className={`grid transition-[grid-template-rows] duration-300 ease-out ${aberta ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
      <div className="overflow-hidden">
        <div className={`mt-1.5 mb-1 flex flex-col gap-0.5 ${recolhido ? '' : 'ml-4 border-l-2 border-white/15 pl-2'}`}>
          {m.filhas.map((f, i) => <Filha key={f.rota} f={f} caminho={caminho} ordem={i} aberta={aberta} recolhido={recolhido} />)}
        </div>
      </div>
    </div>
  );
}

function Mae({ m, caminho, recolhido, aberta, abrir }: PropsMae) {
  const ativa = m.filhas.some((f) => pertence(f, caminho));
  const Icone = m.icone;
  const cor = ativa ? 'clay-primario text-white' : `text-white/90 ${hoverLeve(recolhido)}`;
  const unica = m.filhas.length === 1 ? m.filhas[0] : undefined;
  if (unica) {
    return (
      <NavLink to={unica.rota} title={recolhido ? m.rotulo : undefined} aria-current={ativa ? 'page' : undefined} className={`${ESTILO_ITEM} ${recuo(recolhido)} ${cor}`}>
        <Icone size={20} aria-hidden className="shrink-0" /><Rotulo m={m} ativa={ativa} recolhido={recolhido} />
      </NavLink>
    );
  }
  return (
    <div onKeyDown={(e) => { if (e.key === 'Escape') abrir(null); }}>
      <button type="button" aria-expanded={aberta} aria-controls={`filhas-${m.id}`} title={recolhido ? m.rotulo : undefined} onClick={() => abrir(aberta ? null : m.id)} className={`${ESTILO_ITEM} ${recuo(recolhido)} ${cor}`}>
        <Icone size={20} aria-hidden className="shrink-0" /><Rotulo m={m} ativa={ativa} recolhido={recolhido} />
        {recolhido ? null : <ChevronDown size={14} aria-hidden className={`shrink-0 opacity-60 transition-transform duration-300 ${aberta ? 'rotate-180' : ''}`} />}
      </button>
      <Gaveta m={m} caminho={caminho} aberta={aberta} recolhido={recolhido} />
    </div>
  );
}

export function MenuMaes({ maes, caminho, recolhido }: { readonly maes: readonly MaeMenu[]; readonly caminho: string; readonly recolhido: boolean }) {
  const [aberta, setAberta] = useState<string | null>(null);
  return (
    <nav aria-label="Menu principal" className="flex flex-col gap-1.5 px-3 pb-4">
      {!recolhido ? <p className="px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wider text-white/45 uppercase">Áreas</p> : null}
      {maes.map((m) => <Mae key={m.id} m={m} caminho={caminho} recolhido={recolhido} aberta={aberta === m.id} abrir={setAberta} />)}
    </nav>
  );
}
