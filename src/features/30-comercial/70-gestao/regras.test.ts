/**
 * DMC:    FTT-30-70-95-700A
 * Título: Comercial › Gestão › Testes do catálogo de regras e da matriz de permissões
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { linhaDePermissao, REGRAS } from './regras';

describe('catálogo de regras', () => {
  it('usa os prazos das constantes do sistema', () => {
    expect(REGRAS.some((r) => r.entao.includes('15 dias'))).toBe(true);
    expect(REGRAS.some((r) => r.quando.includes('3 dias'))).toBe(true);
  });
});

describe('matriz de permissões', () => {
  it('segue a alçada 5% / 15% / diretoria', () => {
    expect(linhaDePermissao('vendedor').aprovaAtePct).toBe(5);
    expect(linhaDePermissao('gerente_comercial').aprovaAtePct).toBe(15);
    expect(linhaDePermissao('diretoria').aprovaAtePct).toBe(100);
    expect(linhaDePermissao('projetista').aprovaAtePct).toBeNull();
  });
  it('vendedor vê só os seus negócios; financeiro não vê o comercial', () => {
    expect(linhaDePermissao('vendedor').negocios).toBe('os seus');
    expect(linhaDePermissao('projetista').negocios).toBe('todos');
    expect(linhaDePermissao('financeiro').negocios).toBe('nenhum');
  });
  it('só a diretoria altera parâmetros', () => {
    expect([linhaDePermissao('diretoria').parametros, linhaDePermissao('gerente_comercial').parametros]).toEqual([true, false]);
  });
});
