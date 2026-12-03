/**
 * DMC:    FTT-00-50-10-400A
 * Título: Núcleo › Preferências › Tema e escala: botão flutuante no computador, dentro do menu no celular
 * BREX:   FTT-00-00-00-022A
 *
 * Fica quase escondido no canto inferior direito. Com o mouse parado em cima por 1,5 s,
 * desliza para dentro e mostra as opções. Clique ou teclado abrem na hora.
 */
import { useEffect, useRef, useState } from 'react';
import { Moon, SlidersHorizontal, Sun } from 'lucide-react';
import { aplicarPreferencias, ESCALAS, gravarPreferencias, lerPreferencias, type Preferencias } from '../preferencias';

const ESPERA_ABRIR_MS = 1500;
const ESPERA_FECHAR_MS = 500;

const OPCAO = 'flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium whitespace-nowrap transition-all duration-200';
const ativa = (sim: boolean): string => (sim ? 'clay-primario text-white' : 'text-texto-suave hover:text-texto');

function Opcoes({ p, mudar }: { readonly p: Preferencias; readonly mudar: (n: Partial<Preferencias>) => void }) {
  return (
    <div className="flex items-center gap-2 pr-2 pl-3">
      <div role="radiogroup" aria-label="Tema" className="clay-afundado flex gap-0.5 rounded-full p-1">
        <button type="button" role="radio" aria-checked={p.tema === 'claro'} onClick={() => mudar({ tema: 'claro' })} className={`${OPCAO} ${ativa(p.tema === 'claro')}`}><Sun size={14} aria-hidden /> Claro</button>
        <button type="button" role="radio" aria-checked={p.tema === 'escuro'} onClick={() => mudar({ tema: 'escuro' })} className={`${OPCAO} ${ativa(p.tema === 'escuro')}`}><Moon size={14} aria-hidden /> Escuro</button>
      </div>
      <div role="radiogroup" aria-label="Escala da tela" className="clay-afundado flex gap-0.5 rounded-full p-1">
        {ESCALAS.map((e) => (
          <button key={e} type="button" role="radio" aria-checked={p.escala === e} onClick={() => mudar({ escala: e })} className={`${OPCAO} tabular-nums ${ativa(p.escala === e)}`}>{e}%</button>
        ))}
      </div>
    </div>
  );
}

function usePreferencias(): readonly [Preferencias, (n: Partial<Preferencias>) => void] {
  const [p, setP] = useState<Preferencias>(lerPreferencias);
  const mudar = (n: Partial<Preferencias>) => {
    const novo = { ...p, ...n };
    aplicarPreferencias(novo);
    gravarPreferencias(novo);
    setP(novo);
  };
  return [p, mudar];
}

/** No celular, tema e escala ficam dentro do menu (o botão flutuante cobriria o conteúdo). */
export function OpcoesTelaNoMenu() {
  const [p, mudar] = usePreferencias();
  return (
    <div className="border-t border-white/10 px-1 py-3 md:hidden">
      <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-white/50 uppercase">Tela</p>
      <div className="tema-claro inline-flex rounded-full bg-superficie/95"><Opcoes p={p} mudar={mudar} /></div>
    </div>
  );
}

export function ControlesTela() {
  const [p, mudar] = usePreferencias();
  const [aberto, setAberto] = useState(false);
  const espera = useRef<number | undefined>(undefined);
  const agendar = (abrir: boolean, ms: number) => {
    window.clearTimeout(espera.current);
    espera.current = window.setTimeout(() => setAberto(abrir), ms);
  };
  useEffect(() => () => window.clearTimeout(espera.current), []);
  return (
    <div
      onMouseEnter={() => agendar(true, ESPERA_ABRIR_MS)}
      onMouseLeave={() => agendar(false, ESPERA_FECHAR_MS)}
      onKeyDown={(e) => { if (e.key === 'Escape') setAberto(false); }}
      className={`clay fixed bottom-4 z-50 hidden flex-row-reverse md:flex items-center rounded-full p-1.5 transition-all duration-500 ease-out print:hidden ${aberto ? 'right-4 opacity-100' : 'right-0 translate-x-1/2 opacity-60 hover:opacity-100'}`}
    >
      <button type="button" aria-label="Tema e escala da tela" aria-expanded={aberto} aria-controls="opcoes-tela" title="Tema e escala"
        onClick={() => { window.clearTimeout(espera.current); setAberto(!aberto); }}
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${aberto ? 'clay-primario text-white' : 'text-texto-suave hover:text-primaria'}`}>
        <SlidersHorizontal size={18} aria-hidden />
      </button>
      <div id="opcoes-tela" className={`grid transition-[grid-template-columns,opacity] duration-500 ease-out ${aberto ? 'grid-cols-[1fr] opacity-100' : 'grid-cols-[0fr] opacity-0'}`} inert={!aberto}>
        <div className="overflow-hidden"><Opcoes p={p} mudar={mudar} /></div>
      </div>
    </div>
  );
}
