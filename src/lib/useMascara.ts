/**
 * DMC:    FTT-00-00-70-300A
 * Título: Núcleo › Utilidades › Campo com máscara controlado (mantém o cursor no lugar ao formatar)
 * BREX:   FTT-00-00-00-022A
 */
import { useLayoutEffect, useState, type ChangeEvent } from 'react';
import { mascarar } from './mascaras';

export interface CampoComMascara {
  readonly valor: string;
  readonly definir: (texto: string) => void;
  /** Ref de função: o campo se registra aqui. */
  readonly registrar: (el: HTMLInputElement | null) => void;
  readonly onChange: (e: ChangeEvent<HTMLInputElement>) => void;
}

interface Estado { readonly valor: string; readonly cursor: number | null }

/** Guarda o texto já mascarado e devolve o cursor para depois do mesmo dígito em que a pessoa estava. */
export function useMascara(mascara: (texto: string) => string, inicial = '', aoMudar?: (texto: string) => void): CampoComMascara {
  const [estado, setEstado] = useState<Estado>(() => ({ valor: mascara(inicial), cursor: null }));
  const [el, setEl] = useState<HTMLInputElement | null>(null);
  useLayoutEffect(() => {
    if (el && estado.cursor !== null && document.activeElement === el) el.setSelectionRange(estado.cursor, estado.cursor);
  }, [el, estado]);
  return {
    valor: estado.valor,
    registrar: setEl,
    definir: (texto) => setEstado({ valor: mascara(texto), cursor: null }),
    onChange: (e) => {
      const r = mascarar(e.currentTarget.value, e.currentTarget.selectionStart, mascara);
      setEstado({ valor: r.texto, cursor: r.cursor });
      aoMudar?.(r.texto);
    },
  };
}
