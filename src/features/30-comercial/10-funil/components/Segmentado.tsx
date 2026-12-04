/**
 * DMC:    FTT-30-10-75-400A
 * Título: Comercial › Funil › Controle segmentado (pessoas, visão): uma pílula dividida, só uma parte marcada
 * BREX:   FTT-00-00-00-022A
 *
 * A marca da opção escolhida desliza até a nova opção (tokens.css: .segmento-marca). Com muitas
 * opções, a pílula rola de lado sem empurrar a página.
 */
import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';

export interface Opcao<T extends string> {
  readonly valor: T;
  readonly rotulo: string;
}

interface Props<T extends string> {
  readonly rotulo: string;
  readonly opcoes: readonly Opcao<T>[];
  readonly valor: T;
  readonly mudar: (v: T) => void;
  readonly travado?: boolean;
  /** Tom pastel do fundo (o mesmo do clay); neutro = branco no tema claro, chumbo no escuro. */
  readonly tom?: 'menta' | 'ceu' | 'lilas' | 'neutro';
}

interface Marca {
  readonly x: number;
  readonly largura: number;
}

/** Mede onde a opção marcada está, para a marca deslizar até ela. */
function useMarca(valor: string, quantas: number): { readonly caixa: RefObject<HTMLDivElement | null>; readonly marca: Marca | null } {
  const caixa = useRef<HTMLDivElement>(null);
  const [marca, setMarca] = useState<Marca | null>(null);
  useLayoutEffect(() => {
    const el = caixa.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    const medir = () => setMarca(el ? { x: el.offsetLeft, largura: el.offsetWidth } : null);
    medir();
    if (!el || typeof ResizeObserver !== 'function') return undefined;
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, [valor, quantas]);
  return { caixa, marca };
}

export function Segmentado<T extends string>({ rotulo, opcoes, valor, mudar, travado = false, tom = 'menta' }: Props<T>) {
  const { caixa, marca } = useMarca(valor, opcoes.length);
  const estilo: CSSProperties | undefined = marca ? { width: marca.largura, transform: `translateX(${marca.x}px)` } : undefined;
  return (
    <div className="deslizar-x max-w-full overflow-x-auto rounded-xl" data-lenis-prevent>
      <div ref={caixa} role="group" aria-label={rotulo} className="relative inline-flex min-w-max rounded-xl p-1 shadow-[inset_0_2px_4px_rgb(56_61_75/0.08)]" style={{ backgroundColor: `var(--clay-${tom})` }}>
        {marca ? <span aria-hidden className="segmento-marca absolute top-1 bottom-1 left-0 rounded-lg shadow-[inset_0_2px_3px_rgb(255_255_255/0.6),0_4px_10px_-4px_rgb(56_61_75/0.3)]" style={{ ...estilo, backgroundColor: `var(--clay-${tom}-forte)` }} /> : null}
        {opcoes.map((o) => {
          const marcado = o.valor === valor;
          return (
            <button key={o.valor || 'todos'} type="button" disabled={travado} aria-pressed={marcado} onClick={() => mudar(o.valor)}
              className={`relative z-10 rounded-lg px-3.5 py-1.5 text-sm whitespace-nowrap transition-colors duration-200 disabled:cursor-default ${marcado ? 'font-medium text-texto' : 'text-texto-suave hover:text-texto'}`}>
              {o.rotulo}
            </button>
          );
        })}
      </div>
    </div>
  );
}
