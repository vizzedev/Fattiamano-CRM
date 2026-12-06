/**
 * DMC:    FTT-50-00-20-300A
 * Título: Financeiro › Base › Lançamentos das telas de exemplo e as baixas feitas nesta aba
 * BREX:   FTT-00-00-00-022A
 */
import { useMemo, useSyncExternalStore } from 'react';
import { horarioDaLoja } from '@/lib/formato';
import { useObras } from '@/features/40-pos-venda';
import { gerarLancamentos, type Lancamento } from './lancamentos';

let baixas: ReadonlyMap<string, string> = new Map();
const ouvintes = new Set<() => void>();

function assinar(f: () => void): () => void {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}

/** Dá baixa (ou desfaz) só na memória desta aba: no exemplo nada vai ao banco. */
export function alternarBaixa(id: string, hoje: string): void {
  const nova = new Map(baixas);
  if (nova.has(id)) nova.delete(id);
  else nova.set(id, hoje);
  baixas = nova;
  for (const f of ouvintes) f();
}

export function hojeNaLoja(): string {
  return horarioDaLoja().slice(0, 10);
}

export function useLancamentos(): { readonly lancamentos: readonly Lancamento[]; readonly hoje: string; readonly baixadas: ReadonlyMap<string, string> } {
  const obras = useObras();
  const baixadas = useSyncExternalStore(assinar, () => baixas);
  const hoje = hojeNaLoja();
  const lancamentos = useMemo(
    () => gerarLancamentos(obras, hoje).map((l) => {
      const dia = baixadas.get(l.id);
      return dia && !l.pagoEm ? { ...l, pagoEm: dia } : l;
    }),
    [obras, hoje, baixadas],
  );
  return { lancamentos, hoje, baixadas };
}
