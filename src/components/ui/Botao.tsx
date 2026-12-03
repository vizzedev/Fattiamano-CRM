/**
 * DMC:    FTT-00-10-10-400A
 * Título: Núcleo › Design system › Botão (pílula em clay)
 * BREX:   FTT-00-00-00-022A
 */
import type { ButtonHTMLAttributes } from 'react';

type Variante = 'primario' | 'secundario' | 'fantasma';

const ESTILO: Readonly<Record<Variante, string>> = {
  primario: 'clay-primario text-white hover:brightness-105 active:translate-y-px disabled:opacity-60',
  secundario: 'clay text-texto hover:text-primaria active:clay-afundado',
  fantasma: 'text-texto-suave hover:bg-superficie/70 hover:text-texto',
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variante?: Variante;
}

export function Botao({ variante = 'primario', className = '', ...resto }: Props) {
  return (
    <button
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none ${ESTILO[variante]} ${className}`}
      {...resto}
    />
  );
}
