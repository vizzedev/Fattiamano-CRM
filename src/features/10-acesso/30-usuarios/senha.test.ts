/**
 * DMC:    FTT-10-30-00-700A
 * Título: Identidade e acesso › Usuários › Testes da senha definida pela diretoria
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { novoUsuarioSchema, pedidoSenhaSchema } from './api';

const base = { nome: 'Pessoa Teste', email: 'pessoa@exemplo.com', papel: 'vendedor' };

describe('senha definida pela diretoria', () => {
  it('sem senha, o login sai com senha gerada pelo sistema', () => {
    const r = novoUsuarioSchema.parse(base);
    expect([r.senha, r.exigirTroca]).toEqual([undefined, false]);
  });
  it('senha digitada precisa de 6 caracteres (limite do Supabase)', () => {
    expect(novoUsuarioSchema.safeParse({ ...base, senha: '1234' }).success).toBe(false);
    expect(novoUsuarioSchema.parse({ ...base, senha: 'abc123', exigirTroca: true })).toMatchObject({ senha: 'abc123', exigirTroca: true });
  });
  it('alterar depois aceita senha digitada ou nenhuma (gera provisória)', () => {
    expect(pedidoSenhaSchema.safeParse({ senha: '12345' }).success).toBe(false);
    expect(pedidoSenhaSchema.parse({ exigirTroca: true })).toEqual({ exigirTroca: true });
  });
});
