/**
 * DMC:    FTT-00-20-10-400A
 * Título: Núcleo › Layout › Página de área em construção
 * BREX:   FTT-00-00-00-022A
 */
import { Hammer } from 'lucide-react';

export function PaginaEmConstrucao({ titulo, ciclo }: { readonly titulo: string; readonly ciclo: number }) {
  return (
    <section className="mx-auto w-full min-w-0 max-w-3xl">
      <h1 className="text-2xl font-semibold">{titulo}</h1>
      <div className="mt-6 flex items-start gap-4 rounded-xl border border-dashed border-borda bg-superficie p-6">
        <span className="rounded-lg bg-primaria-suave p-2 text-primaria">
          <Hammer size={20} aria-hidden />
        </span>
        <div>
          <p className="font-medium">Esta área chega no ciclo {ciclo}.</p>
          <p className="mt-1 text-sm text-texto-suave">As telas estão sendo desenhadas e aprovadas antes de entrar aqui.</p>
        </div>
      </div>
    </section>
  );
}
