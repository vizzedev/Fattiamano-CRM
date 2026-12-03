/**
 * DMC:    FTT-00-50-00-700A
 * Título: Núcleo › Preferências › Testes da leitura do tema e da escala
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { interpretar, PADRAO } from './preferencias';

describe('preferências da tela', () => {
  it('lê o que foi salvo', () => {
    expect(interpretar('{"tema":"escuro","escala":150}')).toEqual({ tema: 'escuro', escala: 150 });
  });

  it('volta ao padrão com valores estranhos', () => {
    expect(interpretar(null)).toEqual(PADRAO);
    expect(interpretar('não é json')).toEqual(PADRAO);
    expect(interpretar('{"tema":"roxo","escala":120}')).toEqual(PADRAO);
    expect(interpretar('{"tema":"escuro"}')).toEqual({ tema: 'escuro', escala: 100 });
  });
});
