/**
 * DMC:    FTT-00-40-20-400A
 * Título: Núcleo › Início › Dicas de uso que se alternam (pausa com o mouse em cima)
 * BREX:   FTT-00-00-00-022A
 *
 * As dicas deslizam sozinhas para a esquerda, com movimento suave. Depois da última vem uma cópia
 * da primeira: a faixa continua andando para o mesmo lado e, ao chegar nela, volta ao começo sem animação.
 * No celular, dá para arrastar com o dedo. Com "reduzir movimento", troca sem deslizar.
 */
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Lightbulb } from 'lucide-react';
import type { Papel } from '@/features/10-acesso';
import { dicasPara, TEMPO_DICA_MS } from '../insights';

const ARRASTO_MINIMO_PX = 40;

function useCarrossel(total: number) {
  const [pos, setPos] = useState(0);
  const [animar, setAnimar] = useState(true);
  const [pausado, setPausado] = useState(false);
  useEffect(() => {
    if (pausado || total < 2) return undefined;
    // Sem deslize (reduzir movimento) não há fim de transição: volta ao começo direto.
    const semDeslize = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const id = window.setInterval(() => { setAnimar(true); setPos((x) => (semDeslize ? (x + 1) % total : Math.min(x + 1, total))); }, TEMPO_DICA_MS);
    return () => window.clearInterval(id);
  }, [pausado, total]);
  useEffect(() => {
    if (animar) return undefined;
    // Depois do salto sem animação para o começo, religa o deslize no quadro seguinte.
    const id = requestAnimationFrame(() => setAnimar(true));
    return () => cancelAnimationFrame(id);
  }, [animar]);
  const fimDoDeslize = () => { if (pos >= total) { setAnimar(false); setPos(0); } };
  const ir = (j: number) => { setAnimar(true); setPos(((j % total) + total) % total); };
  return { pos, animar, setPausado, fimDoDeslize, ir, atual: pos % Math.max(total, 1) };
}

export function Insights({ papel }: { readonly papel: Papel }) {
  const dicas = dicasPara(papel);
  const c = useCarrossel(dicas.length);
  const inicioArrasto = useRef<number | null>(null);
  if (dicas.length === 0) return null;
  const faixa = dicas.length > 1 && dicas[0] ? [...dicas, dicas[0]] : dicas;
  const soltar = (e: PointerEvent) => {
    const de = inicioArrasto.current;
    inicioArrasto.current = null;
    if (de === null) return;
    const dx = e.clientX - de;
    if (Math.abs(dx) >= ARRASTO_MINIMO_PX) c.ir(c.atual + (dx < 0 ? 1 : -1));
  };
  return (
    <section aria-label="Dicas de uso" onMouseEnter={() => c.setPausado(true)} onMouseLeave={() => c.setPausado(false)}
      className="flex items-center gap-4 rounded-[2rem] bg-[var(--clay-menta)] p-5 shadow-[0_10px_24px_-10px_rgb(56_61_75/0.25),inset_0_2px_3px_rgb(255_255_255/0.8)]">
      <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--clay-menta-forte)] shadow-[inset_0_2px_3px_rgb(255_255_255/0.6)]"><Lightbulb size={22} /></span>
      <div className="min-w-0 flex-1 touch-pan-y overflow-hidden" onPointerDown={(e) => { inicioArrasto.current = e.clientX; }} onPointerUp={soltar} onPointerCancel={() => { inicioArrasto.current = null; }}>
        <div
          onTransitionEnd={c.fimDoDeslize}
          style={{ transform: `translate3d(${-c.pos * 100}%, 0, 0)` }}
          className={`flex ${c.animar ? 'transition-transform duration-700 ease-[cubic-bezier(0.65,0,0.2,1)] motion-reduce:transition-none' : ''}`}
        >
          {faixa.map((d, j) => (
            <div key={`${d.titulo}-${j}`} aria-hidden={j !== c.pos} aria-live={j === c.pos ? 'polite' : undefined} className="w-full shrink-0 pr-2 select-none">
              <p className="text-[11px] font-semibold tracking-wider text-texto-suave uppercase">Você sabia? · {d.titulo}</p>
              <p className="mt-0.5 text-sm">{d.texto}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="hidden gap-1.5 sm:flex">
        {dicas.map((d, j) => (
          <button key={d.titulo} type="button" aria-label={`Ver dica ${j + 1}`} aria-pressed={j === c.atual} onClick={() => c.ir(j)}
            className={`h-2 rounded-full transition-all duration-300 ${j === c.atual ? 'w-5 bg-texto' : 'w-2 bg-texto/25 hover:bg-texto/50'}`} />
        ))}
      </div>
    </section>
  );
}
