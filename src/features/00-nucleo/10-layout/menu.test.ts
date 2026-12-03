/**
 * DMC:    FTT-00-20-10-700A
 * Título: Núcleo › Layout › Testes do menu em mães e filhas
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { Home } from 'lucide-react';
import { maeAtiva, maesPara, tituloDaPagina, type MaeMenu } from './menu';

const MAES: readonly MaeMenu[] = [
  { id: 'inicio', rotulo: 'Início', subtitulo: '', icone: Home, filhas: [{ area: null, rota: '/', rotulo: 'Início', subtitulo: '', icone: Home }] },
  {
    id: 'comercial', rotulo: 'Comercial', subtitulo: 'Até o fechamento', icone: Home, filhas: [
      { area: 'comercial', rota: '/comercial', rotulo: 'Funil comercial', subtitulo: '', icone: Home, prefixos: ['/comercial/negocios'] },
      { area: 'comercial', rota: '/comercial/paineis', rotulo: 'Gestão comercial', subtitulo: '', icone: Home, papeis: ['diretoria'], abas: [{ rota: '/comercial/paineis', rotulo: 'Painéis' }, { rota: '/comercial/comissoes', rotulo: 'Comissões' }] },
    ],
  },
  { id: 'financeiro', rotulo: 'Financeiro', subtitulo: '', icone: Home, filhas: [{ area: 'financeiro', rota: '/financeiro', rotulo: 'Funil financeiro', subtitulo: '', icone: Home }] },
];

describe('menu em mães e filhas', () => {
  it('mãe sem filha visível some; filha restrita some para quem não pode', () => {
    const vendedor = maesPara(MAES, { papel: 'vendedor' }, ['comercial']);
    expect(vendedor.map((m) => [m.id, m.filhas.length])).toEqual([['inicio', 1], ['comercial', 1]]);
  });
  it('a mãe ativa é a da filha que contém o caminho, inclusive por aba e prefixo', () => {
    expect(maeAtiva(MAES, '/comercial/negocios/n1')?.id).toBe('comercial');
    expect(maeAtiva(MAES, '/comercial/comissoes')?.id).toBe('comercial');
    expect(maeAtiva(MAES, '/financeiro')?.id).toBe('financeiro');
  });
  it('o topo mostra área › seção e, em destaque, a aba ou a página interna', () => {
    expect(tituloDaPagina(MAES, '/comercial/comissoes', { papel: 'diretoria' })).toEqual({ area: 'Comercial › Gestão comercial', titulo: 'Comissões' });
    expect(tituloDaPagina(MAES, '/comercial', { papel: 'diretoria' })).toEqual({ area: 'Comercial', titulo: 'Funil comercial' });
    expect(tituloDaPagina(MAES, '/', { papel: 'diretoria' })).toEqual({ area: '', titulo: 'Início' });
  });
});
