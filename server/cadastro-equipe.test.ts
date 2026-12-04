/**
 * DMC:    FTT-10-30-00-710A
 * Título: Identidade e acesso › Usuários › Testes da ligação do login ao cadastro da equipe
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { acharCadastroLivre, normalizar, type Cadastro } from './cadastro-equipe.ts';

const c = (id: string, tipo: Cadastro['tipo'], [nome, email]: readonly [string, string], perfil: string | null = null): Cadastro => ({ id, tipo, nome, email, perfil_id: perfil, ativo: true });
const equipe = [
  c('1', 'vendedora', ['Fernanda Exemplo', 'fernanda@exemplo.com']),
  c('2', 'vendedora', ['Bruna Exemplo', 'bruna@exemplo.com'], 'login-bruna'),
  c('3', 'projetista', ['Letícia Exemplo', 'leticia@exemplo.com']),
  c('4', 'projetista', ['Outra Pessoa', 'Leticia.Login@Exemplo.com']),
];

describe('ligação do login ao cadastro da equipe', () => {
  it('normaliza acento, maiúsculas e espaços', () => {
    expect(normalizar('  Letícia   MOURA ')).toBe('leticia moura');
  });
  it('acha primeiro pelo e-mail, sem diferença de maiúsculas', () => {
    expect(acharCadastroLivre(equipe, 'projetista', 'Letícia Exemplo', 'leticia.login@exemplo.com')?.id).toBe('4');
  });
  it('sem e-mail igual, acha pelo nome sem acento', () => {
    expect(acharCadastroLivre(equipe, 'projetista', 'leticia exemplo', 'nova@exemplo.com')?.id).toBe('3');
  });
  it('não pega cadastro de outro tipo nem já ligado a outro login', () => {
    expect(acharCadastroLivre(equipe, 'projetista', 'Fernanda Exemplo', 'fernanda@exemplo.com')).toBeUndefined();
    expect(acharCadastroLivre(equipe, 'vendedora', 'Bruna Exemplo', 'bruna@exemplo.com')).toBeUndefined();
  });
});
