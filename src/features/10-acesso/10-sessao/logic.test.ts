/**
 * DMC:    FTT-10-10-00-700A
 * Título: Identidade e acesso › Sessão › Testes das regras de permissão e alçada
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { alcadaNecessaria, papelAprovaDesconto, podeAcessarArea } from './logic';

describe('alcadaNecessaria', () => {
  it('libera até 5% para vendedor', () => {
    expect(alcadaNecessaria(0)).toBe('vendedor');
    expect(alcadaNecessaria(5)).toBe('vendedor');
  });
  it('pede gerente entre 5% e 15%', () => {
    expect(alcadaNecessaria(5.01)).toBe('gerente_comercial');
    expect(alcadaNecessaria(15)).toBe('gerente_comercial');
  });
  it('pede diretoria acima de 15%', () => {
    expect(alcadaNecessaria(15.5)).toBe('diretoria');
  });
  it('recusa desconto fora da faixa', () => {
    expect(() => alcadaNecessaria(-1)).toThrow(RangeError);
    expect(() => alcadaNecessaria(Number.NaN)).toThrow(RangeError);
  });
  it('recusa limites invertidos', () => {
    expect(() => alcadaNecessaria(3, { vendedorPct: 10, gerentePct: 5 })).toThrow(RangeError);
  });
});

describe('papelAprovaDesconto', () => {
  it('gerente aprova 10% mas não 20%', () => {
    expect(papelAprovaDesconto('gerente_comercial', 10)).toBe(true);
    expect(papelAprovaDesconto('gerente_comercial', 20)).toBe(false);
  });
  it('projetista não aprova desconto', () => {
    expect(papelAprovaDesconto('projetista', 1)).toBe(false);
  });
});

describe('podeAcessarArea', () => {
  it('vendedor não vê o financeiro', () => {
    expect(podeAcessarArea('vendedor', 'financeiro')).toBe(false);
  });
  it('diretoria vê tudo', () => {
    expect(podeAcessarArea('diretoria', 'administracao')).toBe(true);
  });
});
