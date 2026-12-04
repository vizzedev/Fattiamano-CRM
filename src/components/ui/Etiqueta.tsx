/**
 * DMC:    FTT-00-10-30-400A
 * Título: Núcleo › Design system › Etiqueta e painel
 * BREX:   FTT-00-00-00-022A
 */
import type { ReactNode } from 'react';

type Tom = 'neutro' | 'primaria' | 'petroleo' | 'alerta' | 'sucesso' | 'erro';

const TOM: Readonly<Record<Tom, string>> = {
  neutro: 'bg-borda/60 text-texto',
  primaria: 'bg-primaria-suave text-primaria-escura',
  petroleo: 'bg-petroleo/15 text-petroleo',
  alerta: 'bg-alerta/15 text-alerta',
  sucesso: 'bg-sucesso/15 text-sucesso',
  erro: 'bg-erro/10 text-erro',
};

export function Etiqueta({ tom = 'neutro', children }: { readonly tom?: Tom; readonly children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${TOM[tom]}`}>{children}</span>;
}

interface PropsPainel {
  readonly titulo?: string;
  /** Botão pequeno colado ao título (ex.: olho para recolher). */
  readonly junto?: ReactNode;
  readonly acao?: ReactNode;
  readonly children: ReactNode;
  readonly className?: string;
}

export function Painel({ titulo, junto, acao, children, className = '' }: PropsPainel) {
  return (
    <section className={`clay min-w-0 rounded-3xl p-4 ${className}`}>
      {titulo ? (
        <header className="mb-3 flex items-center justify-between gap-3">
          <span className="flex min-w-0 items-center gap-1">
            <h2 className="text-sm font-semibold text-texto-suave">{titulo}</h2>
            {junto}
          </span>
          {acao}
        </header>
      ) : null}
      {children}
    </section>
  );
}
