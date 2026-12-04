/**
 * DMC:    FTT-00-00-70-700A
 * Título: Núcleo › Utilidades › Testes das máscaras de digitação
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { cursorDepois, lerMoeda, mascararDocumento, mascararMoeda, mascararTelefone, moedaNoCampo } from './mascaras';

describe('máscaras', () => {
  it('moeda: dígitos entram pela direita e os centavos sempre aparecem', () => {
    expect(['', '4', '45', '400000', '40000000', '400.000,00', '0005', 'R$ 1.234,5'].map(mascararMoeda))
      .toEqual(['', '0,04', '0,45', '4.000,00', '400.000,00', '400.000,00', '0,05', '123,45']);
  });
  it('lê o valor com ponto de milhar e vírgula decimal', () => {
    expect([lerMoeda('400.000'), lerMoeda('1.234,56'), lerMoeda('R$ 80.000'), lerMoeda('')]).toEqual([400000, 1234.56, 80000, Number.NaN]);
    expect([moedaNoCampo(400000), moedaNoCampo(1234.5)]).toEqual(['400.000,00', '1.234,50']);
  });
  it('CPF e CNPJ se formam conforme os dígitos', () => {
    expect(['123', '1234567', '12345678901', '123456789012', '12345678000199'].map((t) => mascararDocumento(t)))
      .toEqual(['123', '123.456.7', '123.456.789-01', '12.345.678/9012', '12.345.678/0001-99']);
    expect(mascararDocumento('12345678000199', 'pf')).toBe('123.456.780-00');
  });
  it('telefone com 10 ou 11 dígitos', () => {
    expect([mascararTelefone('67999990000'), mascararTelefone('6733334444'), mascararTelefone('67')]).toEqual(['(67) 99999-0000', '(67) 3333-4444', '(67']);
  });
  it('cursor mantém os mesmos dígitos à direita', () => {
    // "4000|" → "4.000|"; "40|00" → "4.0|00"; CPF "123|4" → "123.|4"
    expect(cursorDepois('4000', 4, '4.000')).toBe(5);
    expect(cursorDepois('4000', 2, '4.000')).toBe(3);
    expect(cursorDepois('1234', 3, '123.4')).toBe(4);
  });
});
