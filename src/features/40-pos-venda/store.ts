/**
 * DMC:    FTT-40-00-40-300A
 * Título: Pós-venda › Base › Estado das telas de exemplo (só na memória do navegador)
 * BREX:   FTT-00-00-00-022A
 *
 * Fase 0: avançar etapa, marcar ambiente e registrar termo mudam só esta aba do navegador.
 * Ao recarregar, tudo volta aos dados de exemplo. Nada vai ao banco.
 */
import { useSyncExternalStore } from 'react';
import { OBRAS_EXEMPLO } from './exemplo';
import { proximaEtapa } from './logic';
import type { EtapaPos, Obra, SituacaoAmbiente, TermoEntrega } from './schemas';

let obras: readonly Obra[] = OBRAS_EXEMPLO;
const ouvintes = new Set<() => void>();

function assinar(f: () => void): () => void {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}

function trocar(id: string, mudar: (o: Obra) => Obra): void {
  obras = obras.map((o) => (o.id === id ? mudar(o) : o));
  for (const f of ouvintes) f();
}

export function useObras(): readonly Obra[] {
  return useSyncExternalStore(assinar, () => obras);
}

export function useObra(id: string | undefined): Obra | undefined {
  return useObras().find((o) => o.id === id);
}

export function moverPara(id: string, etapa: EtapaPos): void {
  trocar(id, (o) => (o.etapa === etapa ? o : { ...o, etapa, status: undefined, diasNaEtapa: 0 }));
}

export function avancarEtapa(id: string): void {
  trocar(id, (o) => ({ ...o, etapa: proximaEtapa(o.etapa), status: undefined, diasNaEtapa: 0 }));
}

const SEGUINTE: Readonly<Record<SituacaoAmbiente, SituacaoAmbiente>> = {
  aguardando: 'descarregado', descarregado: 'montando', montando: 'concluido', concluido: 'concluido',
};

/** Passa o ambiente para a situação seguinte; ao concluir, grava a data (hoje) e conta uma foto a mais. */
export function avancarAmbiente(id: string, nome: string, hoje: string): void {
  trocar(id, (o) => ({
    ...o,
    ambientes: o.ambientes.map((a) => {
      if (a.nome !== nome) return a;
      const situacao = SEGUINTE[a.situacao];
      return { ...a, situacao, fotos: a.fotos + 1, ...(situacao === 'concluido' ? { concluidoEm: a.concluidoEm ?? hoje } : {}) };
    }),
  }));
}

export function registrarTermo(id: string, termo: TermoEntrega): void {
  trocar(id, (o) => ({ ...o, termo }));
}

export function marcarPosObra(id: string, indice: number): void {
  trocar(id, (o) => ({ ...o, posObra: o.posObra.map((p, i) => (i === indice ? { ...p, feito: !p.feito } : p)) }));
}

/** Muda o status da obra dentro da etapa (colunas do workspace da etapa). */
export function mudarStatus(id: string, status: string): void {
  trocar(id, (o) => ({ ...o, status }));
}
