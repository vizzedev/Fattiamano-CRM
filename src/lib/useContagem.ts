/**
 * DMC:    FTT-00-00-70-310A
 * Título: Núcleo › Utilidades › Número que conta até o valor (ao entrar na página e quando o valor muda)
 * BREX:   FTT-00-00-00-022A
 *
 * Ao montar, o número sobe de zero até o valor, rápido no começo e devagar no fim, como se estivesse
 * sendo somado. Quando o valor muda (um filtro, por exemplo), ele anda do valor anterior até o novo.
 * Para quem pediu menos movimento, mostra o valor direto.
 */
import { useEffect, useRef, useState } from 'react';

const menosMovimento = (): boolean => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** `atraso`: espera a entrada da página antes de começar a contar. */
export function useContagem(alvo: number, duracao = 1600, atraso = 250): number {
  const [valor, setValor] = useState(() => (menosMovimento() ? alvo : 0));
  const atual = useRef(valor);
  useEffect(() => {
    if (menosMovimento() || atual.current === alvo) { atual.current = alvo; return undefined; }
    const de = atual.current;
    const inicio = performance.now() + (de === 0 ? atraso : 0);
    let quadro = 0;
    const passo = (agora: number) => {
      const p = Math.min(1, Math.max(0, (agora - inicio) / duracao));
      const v = p === 1 ? alvo : de + (alvo - de) * (1 - (1 - p) ** 3);
      atual.current = v;
      setValor(v);
      if (p < 1) quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [alvo, duracao, atraso]);
  return menosMovimento() ? alvo : valor;
}
