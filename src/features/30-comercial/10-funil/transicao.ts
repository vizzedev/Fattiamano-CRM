/**
 * DMC:    FTT-30-10-07-300A
 * Título: Comercial › Funil › Transição com continuidade entre o funil e o workspace da etapa
 * BREX:   FTT-00-00-00-022A
 *
 * Usa as transições de visão do navegador: a pílula da etapa vira o título do workspace e cada card
 * viaja até a coluna de status dele. Sem suporte no navegador, a tela só troca (nada quebra).
 * Com "menos movimento" ligado no sistema, vira um esmaecer curto, sem deslocamento (tokens.css).
 */
import { useState } from 'react';
import { flushSync } from 'react-dom';

const ESPERA_MAX_MS = 700;

function esperarElemento(seletor: string): Promise<void> {
  const fim = performance.now() + ESPERA_MAX_MS;
  return new Promise((resolver) => {
    const olhar = () => {
      if (document.querySelector(seletor) !== null || performance.now() > fim) resolver();
      else setTimeout(olhar, 16); // durante a transição o navegador não desenha quadros: rAF não roda
    };
    olhar();
  });
}

/**
 * Troca de tela com transição. `mudar` navega; `pronto` é o seletor de um elemento da tela nova,
 * esperado antes da foto final (a tela pode estar sendo baixada sob demanda).
 */
export function transicionar(mudar: () => void, pronto: string): void {
  const raiz = document.documentElement;
  if (typeof document.startViewTransition !== 'function') { mudar(); return; }
  raiz.dataset.vt = 'etapa';
  const t = document.startViewTransition(async () => {
    flushSync(mudar);
    await esperarElemento(pronto);
  });
  void t.finished.catch(() => undefined).finally(() => { delete raiz.dataset.vt; });
}

/**
 * true quando a tela montou dentro de uma transição: ela já entra pelo movimento da transição,
 * então não repete a entrada em cascata depois (a classe sem-entrada-dupla desliga em tokens.css).
 */
export function useEntrouPorTransicao(): boolean {
  const [entrou] = useState(() => document.documentElement.dataset.vt !== undefined);
  return entrou;
}
