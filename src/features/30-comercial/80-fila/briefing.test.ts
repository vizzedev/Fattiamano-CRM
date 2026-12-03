/**
 * DMC:    FTT-30-80-00-700A
 * Título: Comercial › Fila e briefing › Testes do briefing modular e das fórmulas
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import {
  BRIEFING_VAZIO, calcularAmbiente, calcularGerais, chaveDoRotulo, conferirFormula, MODELO_DE_PARTIDA, problemasDoModelo, progressoDoBriefing,
  type Briefing, type ModeloBriefing,
} from './briefing';
import { avaliar, lerFormula } from './formula';

const comAmbientes: Briefing = {
  ...BRIEFING_VAZIO,
  gerais: { led: true, estilo: ['Moderno'] },
  ambientes: [
    { id: 'a1', nome: 'Cozinha', valores: { portas: 10, gavetas: 4 } },
    { id: 'a2', nome: 'Suíte', valores: { portas: '6', gavetas: '' } },
  ],
};

describe('chaveDoRotulo', () => {
  it('tira acento, troca espaço por _ e numera repetidas', () => {
    expect(chaveDoRotulo('Cor principal', [])).toBe('cor_principal');
    expect(chaveDoRotulo('Área útil (m²)', [])).toBe('area_util_m');
    expect(chaveDoRotulo('2 andar', [])).toBe('c_2_andar');
    expect(chaveDoRotulo('Portas', ['portas', 'portas_2'])).toBe('portas_3');
  });
});

describe('fórmulas', () => {
  const ctx = { campo: (k: string) => ({ a: 2, b: 3 }[k] ?? null), agregar: () => null };
  it('respeita precedência e parênteses', () => {
    expect(avaliar(lerFormula('a + b * 2'), ctx)).toBe(8);
    expect(avaliar(lerFormula('(a + b) * 2'), ctx)).toBe(10);
    expect(avaliar(lerFormula('-a + 1,5'), ctx)).toBe(-0.5);
  });
  it('divisão por zero e campos todos vazios dão vazio', () => {
    expect(avaliar(lerFormula('a / 0'), ctx)).toBeNull();
    expect(avaliar(lerFormula('x + y'), ctx)).toBeNull();
  });
  it('explica o erro em português', () => {
    expect(conferirFormula('portas +', 'porAmbiente', MODELO_DE_PARTIDA, 'frentes')).toMatch(/terminou/);
    expect(conferirFormula('largura * 2', 'porAmbiente', MODELO_DE_PARTIDA, 'frentes')).toBe('Não há campo largura no ambiente.');
    expect(conferirFormula('soma(portas)', 'porAmbiente', MODELO_DE_PARTIDA, 'frentes')).toMatch(/só valem nos campos gerais/);
    expect(conferirFormula('frentes + 1', 'porAmbiente', MODELO_DE_PARTIDA, 'frentes')).toMatch(/próprio campo/);
    expect(conferirFormula('total(portas)', 'gerais', MODELO_DE_PARTIDA, 'x')).toMatch(/Não conheço/);
  });
});

describe('contas do briefing', () => {
  it('calcula no ambiente e nos gerais com soma', () => {
    expect(calcularAmbiente(MODELO_DE_PARTIDA, { portas: 10, gavetas: 4 })['frentes']).toBe(14);
    const g = calcularGerais(MODELO_DE_PARTIDA, comAmbientes);
    expect(g['total_de_portas']).toBe(16);
    expect(g['total_de_frentes']).toBe(20);
  });
  it('ciclo entre calculados dá vazio em vez de travar', () => {
    const ciclo: ModeloBriefing = {
      gerais: [{ id: 'x', rotulo: 'X', tipo: 'calculado', formula: 'y + 1', ativo: true }, { id: 'y', rotulo: 'Y', tipo: 'calculado', formula: 'x + 1', ativo: true }],
      porAmbiente: [],
    };
    expect(calcularGerais(ciclo, BRIEFING_VAZIO)['x']).toBeNull();
  });
  it('progresso conta só perguntas ativas e não calculadas', () => {
    const p = progressoDoBriefing(MODELO_DE_PARTIDA, comAmbientes);
    expect(p.total).toBe(8 + 8 * 2);
    expect(p.feitas).toBe(2 + 2 + 1);
  });
});

describe('modelo', () => {
  it('o de partida não tem problemas', () => {
    expect(problemasDoModelo(MODELO_DE_PARTIDA)).toEqual([]);
  });
  it('aponta nome vazio, chave repetida, seleção sem opções e fórmula errada', () => {
    const ruim: ModeloBriefing = {
      gerais: [
        { id: 'a', rotulo: ' ', tipo: 'texto', ativo: true },
        { id: 'a', rotulo: 'A2', tipo: 'selecao', opcoes: [' ', ''], ativo: true },
        { id: 'b', rotulo: 'B', tipo: 'calculado', formula: 'soma(nada)', ativo: true },
      ],
      porAmbiente: [],
    };
    const erros = problemasDoModelo(ruim);
    expect(erros).toHaveLength(4);
    expect(erros.join(' ')).toMatch(/sem nome.*repetida.*precisa de opções.*nada/);
  });
});
