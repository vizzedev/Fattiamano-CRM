/**
 * DMC:    FTT-00-00-50-700A
 * Título: Núcleo › Dados › Testes da camada de leitura paginada
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { agruparPor, colunasDe, termoSeguro } from './dados';

describe('colunasDe', () => {
  it('lista as colunas do schema quando todas existem', () => {
    expect(colunasDe(z.object({ id: z.string(), nome: z.string(), valor: z.number().nullable() }))).toBe('id,nome,valor');
  });
  it('pede todas (*) quando alguma coluna é opcional (migração ainda não aplicada)', () => {
    expect(colunasDe(z.object({ id: z.string(), pedido: z.unknown().optional() }))).toBe('*');
  });
});

describe('termoSeguro', () => {
  it('tira o que o filtro do banco interpretaria', () => {
    expect(termoSeguro('ana,(silva)*%')).toBe('ana  silva');
  });
  it('limita o tamanho', () => {
    expect(termoSeguro('a'.repeat(200))).toHaveLength(80);
  });
});

describe('agruparPor', () => {
  it('agrupa em uma passada, mantendo a ordem', () => {
    const g = agruparPor([{ p: 'a', n: 1 }, { p: 'b', n: 2 }, { p: 'a', n: 3 }], (x) => x.p);
    expect(g.get('a')?.map((x) => x.n)).toEqual([1, 3]);
    expect(g.get('b')?.map((x) => x.n)).toEqual([2]);
    expect(g.get('c')).toBeUndefined();
  });
});
