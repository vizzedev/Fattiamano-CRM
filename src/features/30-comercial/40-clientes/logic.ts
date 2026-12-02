/**
 * DMC:    FTT-30-40-00-200A
 * Título: Comercial › Clientes › Validação de CPF, CNPJ e dados para contrato
 * BREX:   FTT-00-00-00-022A
 */
import type { Cliente } from '../00-base/schemas';

const soDigitos = (s: string): string => s.replace(/\D/g, '');

function digito(base: string, pesos: readonly number[]): number {
  const soma = pesos.reduce((s, p, i) => s + p * Number(base[i]), 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

export function cpfValido(valor: string): boolean {
  const d = soDigitos(valor);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const d1 = digito(d, [10, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = digito(d, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d.endsWith(`${d1}${d2}`);
}

export function cnpjValido(valor: string): boolean {
  const d = soDigitos(valor);
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const d1 = digito(d, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = digito(d, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d.endsWith(`${d1}${d2}`);
}

export type ErrosCliente = Partial<Record<'nome' | 'documento' | 'telefone' | 'email', string>>;

export function validarCliente(c: Cliente): ErrosCliente {
  const erros: { -readonly [K in keyof ErrosCliente]: string } = {};
  if (c.nome.trim().length < 2) erros.nome = 'Informe o nome completo.';
  if (soDigitos(c.telefone).length < 10) erros.telefone = 'Telefone com DDD.';
  if (c.email !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) erros.email = 'E-mail inválido.';
  const docOk = c.tipoPessoa === 'pf' ? cpfValido(c.documento) : cnpjValido(c.documento);
  if (c.documento !== '' && !docOk) erros.documento = c.tipoPessoa === 'pf' ? 'CPF inválido.' : 'CNPJ inválido.';
  return erros;
}

/** O que ainda falta no cadastro para emitir o contrato. */
export function pendenciasParaContrato(c: Cliente): string[] {
  const faltas: string[] = [];
  if (c.documento === '') faltas.push(c.tipoPessoa === 'pf' ? 'CPF' : 'CNPJ');
  if (c.endereco === '') faltas.push(c.tipoPessoa === 'pf' ? 'endereço residencial' : 'endereço da sede');
  if (c.enderecoObra === '') faltas.push('endereço da obra');
  if (c.email === '') faltas.push('e-mail');
  return faltas;
}
