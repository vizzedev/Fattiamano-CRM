/**
 * DMC:    FTT-00-00-40-700A
 * Título: Núcleo › Utilidades › Testes do valor por extenso
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { reaisPorExtenso } from './extenso';

describe('reaisPorExtenso', () => {
  it('escreve como o contrato atual', () => {
    expect(reaisPorExtenso(285511.84)).toBe('duzentos e oitenta e cinco mil e quinhentos e onze reais e oitenta e quatro centavos');
  });
  it('trata cem, mil, um real e milhões redondos', () => {
    expect(reaisPorExtenso(100)).toBe('cem reais');
    expect(reaisPorExtenso(1000)).toBe('mil reais');
    expect(reaisPorExtenso(1.01)).toBe('um real e um centavo');
    expect(reaisPorExtenso(2_000_000)).toBe('dois milhões de reais');
    expect(reaisPorExtenso(1_200_015)).toBe('um milhão e duzentos mil e quinze reais');
  });
  it('recusa valor negativo', () => {
    expect(() => reaisPorExtenso(-1)).toThrow(RangeError);
  });
});
