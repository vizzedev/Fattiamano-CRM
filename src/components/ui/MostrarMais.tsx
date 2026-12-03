/**
 * DMC:    FTT-00-10-60-400A
 * Título: Núcleo › Design system › Mostrar mais (fim de lista paginada que carrega sozinho ao aparecer)
 * BREX:   FTT-00-00-00-022A
 */
import { useEffect, useRef } from 'react';

interface Props {
  readonly restantes: number;
  readonly mostrarMais: () => void;
  readonly carregando?: boolean;
  /** Carrega sozinho quando o botão entra na tela (rolagem infinita). */
  readonly automatico?: boolean;
  readonly className?: string;
}

export function MostrarMais({ restantes, mostrarMais, carregando = false, automatico = true, className = '' }: Props) {
  const ref = useRef<HTMLButtonElement>(null);
  const pedir = useRef(mostrarMais);
  useEffect(() => { pedir.current = mostrarMais; }, [mostrarMais]);
  useEffect(() => {
    const alvo = ref.current;
    if (!automatico || !alvo || restantes <= 0 || typeof IntersectionObserver === 'undefined') return undefined;
    const observador = new IntersectionObserver((entradas) => {
      if (entradas.some((e) => e.isIntersecting)) pedir.current();
    }, { rootMargin: '320px 0px' });
    observador.observe(alvo);
    return () => observador.disconnect();
  }, [automatico, restantes]);
  if (restantes <= 0 && !carregando) return null;
  return (
    <button
      ref={ref}
      type="button"
      onClick={mostrarMais}
      disabled={carregando}
      className={`mx-auto flex h-9 items-center justify-center rounded-full px-4 text-sm font-medium text-texto-suave hover:bg-superficie/80 hover:text-texto disabled:opacity-60 ${className}`}
    >
      {carregando ? 'Carregando…' : `Mostrar mais (${restantes.toLocaleString('pt-BR')})`}
    </button>
  );
}
