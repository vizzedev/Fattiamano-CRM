/**
 * DMC:    FTT-00-40-20-400A
 * Título: Núcleo › Início › Dicas de uso que se alternam (pausa com o mouse em cima)
 * BREX:   FTT-00-00-00-022A
 */
import { useEffect, useState } from 'react';
import { Lightbulb } from 'lucide-react';
import type { Papel } from '@/features/10-acesso';
import { dicasPara, TEMPO_DICA_MS } from '../insights';

export function Insights({ papel }: { readonly papel: Papel }) {
  const dicas = dicasPara(papel);
  const [i, setI] = useState(0);
  const [pausado, setPausado] = useState(false);
  useEffect(() => {
    if (pausado || dicas.length < 2) return undefined;
    const id = window.setInterval(() => setI((x) => (x + 1) % dicas.length), TEMPO_DICA_MS);
    return () => window.clearInterval(id);
  }, [pausado, dicas.length]);
  const dica = dicas[i % Math.max(dicas.length, 1)];
  if (!dica) return null;
  return (
    <section aria-label="Dicas de uso" onMouseEnter={() => setPausado(true)} onMouseLeave={() => setPausado(false)}
      className="flex items-center gap-4 rounded-[2rem] bg-[var(--clay-menta)] p-5 shadow-[0_10px_24px_-10px_rgb(56_61_75/0.25),inset_0_2px_3px_rgb(255_255_255/0.8)]">
      <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--clay-menta-forte)] shadow-[inset_0_2px_3px_rgb(255_255_255/0.6)]"><Lightbulb size={22} /></span>
      <div key={i} aria-live="polite" className="min-w-0 flex-1 animate-[surgir_400ms_ease-out]">
        <p className="text-[11px] font-semibold tracking-wider text-texto-suave uppercase">Você sabia? · {dica.titulo}</p>
        <p className="mt-0.5 text-sm">{dica.texto}</p>
      </div>
      <div className="hidden gap-1.5 sm:flex">
        {dicas.map((d, j) => (
          <button key={d.titulo} type="button" aria-label={`Ver dica ${j + 1}`} aria-pressed={j === i % dicas.length} onClick={() => setI(j)}
            className={`h-2 rounded-full transition-all ${j === i % dicas.length ? 'w-5 bg-chumbo' : 'w-2 bg-chumbo/25 hover:bg-chumbo/50'}`} />
        ))}
      </div>
    </section>
  );
}
