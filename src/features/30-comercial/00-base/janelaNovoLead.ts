/**
 * DMC:    FTT-30-00-10-350A
 * Título: Comercial › Base › Estado da janela de novo lead (aberta, minimizada com rascunho, fechada)
 * BREX:   FTT-00-00-00-022A
 *
 * Qualquer tela abre a janela; ela vive acima das rotas, então o rascunho minimizado continua no
 * rodapé enquanto a pessoa navega. Depois de cadastrar, fica um aviso curto com o link da ficha.
 */
import { useSyncExternalStore } from 'react';

export type EstadoJanela = 'fechada' | 'aberta' | 'minimizada';

interface Janela {
  readonly estado: EstadoJanela;
  /** Muda a cada janela nova: o formulário recomeça vazio. */
  readonly vez: number;
  /** Ficha do último lead cadastrado (para o aviso "Lead cadastrado"). */
  readonly criado: { readonly id: string; readonly nome: string } | null;
}

let janela: Janela = { estado: 'fechada', vez: 0, criado: null };
const ouvintes = new Set<() => void>();

function definir(j: Janela): void {
  janela = j;
  ouvintes.forEach((f) => f());
}

/** Abre a janela; se havia rascunho minimizado, volta para ele. */
export function abrirNovoLead(): void {
  definir({ ...janela, estado: 'aberta', vez: janela.estado === 'fechada' ? janela.vez + 1 : janela.vez, criado: null });
}

export function minimizarNovoLead(): void {
  if (janela.estado === 'aberta') definir({ ...janela, estado: 'minimizada' });
}

/** Fecha e descarta o rascunho. */
export function fecharNovoLead(): void {
  definir({ ...janela, estado: 'fechada' });
}

export function leadCriado(id: string, nome: string): void {
  definir({ ...janela, estado: 'fechada', criado: { id, nome } });
}

export function esquecerCriado(): void {
  if (janela.criado) definir({ ...janela, criado: null });
}

export function useJanelaNovoLead(): Janela {
  return useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => janela);
}
