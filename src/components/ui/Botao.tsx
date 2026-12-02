/**
 * DMC:    FTT-00-10-10-400A
 * Título: Núcleo › Design system › Botão
 * BREX:   FTT-00-00-00-022A
 */
import type { ButtonHTMLAttributes } from 'react';

type Variante = 'primario' | 'secundario' | 'fantasma';

const ESTILO: Readonly<Record<Variante, string>> = {
  primario: 'bg-primaria text-white hover:bg-primaria-escura disabled:opacity-60',
  secundario: 'border border-borda bg-superficie text-texto hover:bg-primaria-suave',
  fantasma: 'text-texto-suave hover:bg-primaria-suave hover:text-texto',
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variante?: Variante;
}

export function Botao({ variante = 'primario', className = '', ...resto }: Props) {
  return (
    <button
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed ${ESTILO[variante]} ${className}`}
      {...resto}
    />
  );
}
