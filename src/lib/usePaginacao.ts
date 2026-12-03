/**
 * DMC:    FTT-00-00-50-310A
 * Título: Núcleo › Dados › Paginação na tela (lista já carregada e lista lida do banco página a página)
 * BREX:   FTT-00-00-00-022A
 *
 * Listas grandes desenham só o começo e crescem conforme a pessoa rola (ou toca em "Mostrar mais").
 * Assim a tela abre leve, mesmo com milhares de clientes ou registros.
 */
import { useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import type { Pagina } from './dados';

export interface Paginacao<T> {
  readonly visiveis: readonly T[];
  readonly total: number;
  readonly restantes: number;
  readonly mostrarMais: () => void;
  readonly carregando: boolean;
}

/**
 * Lista que já está em memória: mostra `tamanho` itens e mais `tamanho` a cada pedido.
 * Volta ao começo quando `chave` muda (outra busca, outro filtro).
 */
export function usePaginacaoLocal<T>(lista: readonly T[], tamanho: number, chave = ''): Paginacao<T> {
  const [estado, setEstado] = useState({ chave, quantos: tamanho });
  const quantos = estado.chave === chave ? estado.quantos : tamanho;
  if (estado.chave !== chave) setEstado({ chave, quantos: tamanho });
  const visiveis = lista.length > quantos ? lista.slice(0, quantos) : lista;
  return {
    visiveis,
    total: lista.length,
    restantes: lista.length - visiveis.length,
    mostrarMais: () => setEstado({ chave, quantos: quantos + tamanho }),
    carregando: false,
  };
}

/** Lista lida do banco página a página; cada página fica em cache pela chave. */
export function usePaginacaoServidor<T>(chave: readonly unknown[], ler: (pagina: number) => Promise<Pagina<T>>, ativo = true): Paginacao<T> & { readonly erro: string } {
  const q = useInfiniteQuery({
    queryKey: chave,
    queryFn: ({ pageParam }) => ler(pageParam),
    initialPageParam: 0,
    getNextPageParam: (ultima) => (ultima.temMais ? ultima.pagina + 1 : undefined),
    enabled: ativo,
    staleTime: 30_000,
  });
  const paginas = q.data?.pages ?? [];
  const visiveis = paginas.flatMap((p) => p.linhas);
  const total = paginas.at(-1)?.total ?? 0;
  return {
    visiveis,
    total,
    restantes: Math.max(total - visiveis.length, 0),
    mostrarMais: () => { if (q.hasNextPage && !q.isFetchingNextPage) void q.fetchNextPage(); },
    carregando: q.isPending || q.isFetchingNextPage,
    erro: q.error ? q.error.message : '',
  };
}
