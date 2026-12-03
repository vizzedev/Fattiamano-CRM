/**
 * DMC:    FTT-30-40-00-700A
 * Título: Comercial › Clientes › Testes de validação do cadastro
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import type { Cliente } from '../00-base/schemas';
import { validarProfissional, cnpjValido, cpfValido, pendenciasParaContrato, validarCliente } from './logic';

const base: Cliente = { id: 'x', tipoPessoa: 'pf', nome: 'Ana Souza', telefone: '(67) 99999-0000', email: '', documento: '', endereco: '', enderecoObra: '', origem: 'loja' };

describe('CPF e CNPJ', () => {
  it('confere os dígitos', () => {
    expect(cpfValido('000.000.001-91')).toBe(true);
    expect(cpfValido('111.111.111-11')).toBe(false);
    expect(cpfValido('123.456.789-00')).toBe(false);
    expect(cnpjValido('11.222.333/0001-81')).toBe(true);
    expect(cnpjValido('11.222.333/0001-80')).toBe(false);
  });
});

describe('validarCliente', () => {
  it('aceita cadastro mínimo e aponta documento inválido', () => {
    expect(validarCliente(base)).toEqual({});
    expect(validarCliente({ ...base, documento: '123' }).documento).toBe('CPF inválido.');
  });
  it('lista o que falta para o contrato', () => {
    expect(pendenciasParaContrato(base)).toEqual(['CPF', 'endereço residencial', 'endereço da obra', 'e-mail']);
  });
});

describe('validarProfissional', () => {
  const ok = { nome: 'Studio Lume', telefone: '', email: '', documento: '', percentual: '' };
  it('aceita só o nome', () => expect(validarProfissional(ok)).toEqual({}));
  it('recusa telefone, e-mail, documento e percentual inválidos', () => {
    const e = validarProfissional({ ...ok, telefone: 'xx', email: 'ruim', documento: '111', percentual: '150' });
    expect(Object.keys(e).sort()).toEqual(['documento', 'email', 'percentual', 'telefone']);
  });
});
