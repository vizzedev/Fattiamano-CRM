/**
 * DMC:    FTT-00-00-60-400A
 * Título: Núcleo › Carregamento › Páginas sob demanda (divisão de código, pré-carga ociosa e entrada animada)
 * BREX:   FTT-00-00-00-022A
 *
 * Cada página vira um arquivo próprio, baixado só quando é aberta. Depois que a tela atual termina
 * de abrir, as demais são pré-carregadas em segundo plano (quando o navegador está ocioso e a conexão
 * não é econômica), para a navegação seguinte ser instantânea.
 * Toda página entra com o movimento de "subir" (classe entrada-pagina, em tokens.css).
 */
import { lazy, Suspense, useEffect, useState, type ComponentType, type ReactNode } from 'react';

type Importar<P> = () => Promise<ComponentType<P>>;

const pendentes = new Set<() => Promise<unknown>>();
let agendado = false;

function quandoOcioso(f: () => void): void {
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(f, { timeout: 4000 });
  else setTimeout(f, 1200);
}

function conexaoEconomica(): boolean {
  const c: unknown = Reflect.get(navigator, 'connection');
  return typeof c === 'object' && c !== null && Reflect.get(c, 'saveData') === true;
}

/** Baixa uma página por vez, sempre no ocioso, para não disputar rede e CPU com a tela aberta. */
function preCarregarProxima(): void {
  const proxima = pendentes.values().next();
  if (proxima.done) { agendado = false; return; }
  pendentes.delete(proxima.value);
  proxima.value().catch(() => undefined).finally(() => quandoOcioso(preCarregarProxima));
}

function agendarPreCarga(importar: () => Promise<unknown>): void {
  if (conexaoEconomica()) return;
  pendentes.add(importar);
  if (agendado) return;
  agendado = true;
  setTimeout(() => quandoOcioso(preCarregarProxima), 2500);
}

/**
 * Página carregada sob demanda. `importar` devolve o componente (export nomeado), por exemplo:
 * sobDemanda(() => import('./TelaFunil').then((m) => m.TelaFunil)).
 * Com { animar: false } não ganha a entrada animada (moldura de outras páginas, como as abas do comercial).
 */
export function sobDemanda<P extends object>(importar: Importar<P>, { animar = true }: { readonly animar?: boolean } = {}): ComponentType<P> {
  let promessa: Promise<ComponentType<P>> | null = null;
  const uma = (): Promise<ComponentType<P>> => (promessa ??= importar());
  agendarPreCarga(uma);
  const Preguicosa = lazy(async () => ({ default: await uma() }));
  function Pagina(props: P) {
    if (!animar) return <Preguicosa {...props} />;
    return (
      <div className="entrada-pagina">
        <Preguicosa {...props} />
      </div>
    );
  }
  return Pagina;
}

/** Esqueleto mostrado enquanto a página baixa; só aparece se demorar (evita piscar em conexão rápida). */
function Esqueleto() {
  const [visivel, setVisivel] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisivel(true), 180);
    return () => clearTimeout(t);
  }, []);
  if (!visivel) return null;
  return (
    <div role="status" aria-label="Carregando a página" className="esqueleto flex flex-col gap-4">
      <div className="h-10 w-2/3 max-w-md rounded-2xl" />
      <div className="h-40 rounded-3xl" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-28 rounded-3xl" />
        <div className="h-28 rounded-3xl" />
      </div>
    </div>
  );
}

export function AreaDePagina({ children }: { readonly children: ReactNode }) {
  return <Suspense fallback={<Esqueleto />}>{children}</Suspense>;
}
