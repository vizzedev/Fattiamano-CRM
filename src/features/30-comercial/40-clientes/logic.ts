/**
 * DMC:    FTT-30-40-00-200A
 * Título: Comercial › Clientes › Validação de CPF, CNPJ, telefone e e-mail (clientes e profissionais) e dados para contrato
 * BREX:   FTT-00-00-00-022A
 */
import type { Cliente } from '../00-base/schemas';

export const soDigitos = (s: string): string => s.replace(/\D/g, '');

/** Telefone brasileiro com DDD: 10 ou 11 dígitos (aceita +55 na frente). */
export function telefoneValido(valor: string): boolean {
  if (/[a-zA-Z]/.test(valor)) return false;
  const d = soDigitos(valor).replace(/^55(?=\d{10,11}$)/, '');
  return (d.length === 10 || d.length === 11) && Number(d.slice(0, 2)) >= 11;
}

/** Máscara enquanto digita: (67) 99999-9999. */
export function mascararTelefone(valor: string): string {
  const d = soDigitos(valor).slice(0, 11);
  if (d.length <= 2) return d.length > 0 ? `(${d}` : '';
  const meio = d.length === 11 ? 7 : 6;
  if (d.length <= meio) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, meio)}-${d.slice(meio)}`;
}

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

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** CPF (11 dígitos) ou CNPJ (14 dígitos), conforme o tamanho. */
export function documentoValido(valor: string): boolean {
  return soDigitos(valor).length === 11 ? cpfValido(valor) : cnpjValido(valor);
}

export type ErrosProfissional = Partial<Record<'nome' | 'telefone' | 'email' | 'documento' | 'percentual', string>>;

type DadosProfissional = Readonly<Record<keyof ErrosProfissional, string>>;

const percentualOk = (t: string): boolean => { const n = Number(t.replace(',', '.')); return n >= 0 && n <= 30; };

/** Cada campo: se está certo (campos opcionais vazios passam) e a mensagem quando não está. */
const REGRAS_PROFISSIONAL: Readonly<Record<keyof ErrosProfissional, readonly [(v: string) => boolean, string]>> = {
  nome: [(v) => v.trim().length >= 2, 'Informe o nome.'],
  telefone: [(v) => v === '' || telefoneValido(v), 'Telefone com DDD. Ex.: (67) 99999-9999.'],
  email: [(v) => v === '' || EMAIL.test(v), 'E-mail inválido. Ex.: nome@escritorio.com.br'],
  documento: [(v) => v === '' || documentoValido(v), 'CPF ou CNPJ inválido. Confira os números.'],
  percentual: [(v) => v === '' || percentualOk(v), 'Use um percentual de 0 a 30.'],
};

/** Profissional: nome obrigatório; telefone, e-mail, CPF/CNPJ e percentual conferidos quando preenchidos. */
export function validarProfissional(p: DadosProfissional): ErrosProfissional {
  return Object.fromEntries(Object.entries(REGRAS_PROFISSIONAL).flatMap(([campo, [ok, msg]]) => {
    const valor = Object.entries(p).find(([k]) => k === campo)?.[1] ?? '';
    return ok(valor) ? [] : [[campo, msg]];
  }));
}

export type ErrosCliente = Partial<Record<'nome' | 'documento' | 'telefone' | 'email', string>>;

export function validarCliente(c: Cliente): ErrosCliente {
  const erros: { -readonly [K in keyof ErrosCliente]: string } = {};
  if (c.nome.trim().length < 2) erros.nome = 'Informe o nome completo.';
  if (!telefoneValido(c.telefone)) erros.telefone = 'Telefone com DDD, só números. Ex.: (67) 99999-9999.';
  if (c.email !== '' && !EMAIL.test(c.email)) erros.email = 'E-mail inválido.';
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
