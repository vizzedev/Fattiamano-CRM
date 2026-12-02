/**
 * DMC:    FTT-30-10-90-400A
 * Título: Comercial › Funil › Janela de diálogo das ações do card
 * BREX:   FTT-00-00-00-022A
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export function Dialogo({ titulo, aoFechar, children }: { readonly titulo: string; readonly aoFechar: () => void; readonly children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return createPortal(
    <dialog
      ref={ref}
      aria-label={titulo}
      onClose={aoFechar}
      onClick={(e) => { if (e.target === ref.current) aoFechar(); }}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl border border-borda bg-superficie p-0 text-texto shadow-xl backdrop:bg-chumbo/40"
    >
      <div className="flex flex-col gap-4 p-5">
        <header className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold">{titulo}</h2>
          <button type="button" aria-label="Fechar" onClick={aoFechar} className="rounded-md p-1 text-texto-suave hover:bg-borda/60"><X size={18} aria-hidden /></button>
        </header>
        {children}
      </div>
    </dialog>,
    document.body,
  );
}
