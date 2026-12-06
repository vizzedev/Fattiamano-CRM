/**
 * DMC:    FTT-30-40-50-200A
 * Título: Comercial › Clientes › Endereço em partes (CEP, logradouro, número, bairro, cidade/UF) e o texto que vai ao contrato
 * BREX:   FTT-00-00-00-022A
 *
 * O banco guarda o texto completo (contrato, orçamento e o app antigo leem só ele) e, ao lado,
 * as partes. As partes só valem enquanto montam exatamente o mesmo texto: se o texto mudou por
 * outro caminho, a tela mostra o texto antigo e pede para separar de novo, sem perder nada.
 */
import { soDigitos } from '@/lib/mascaras';
import type { Cliente, EnderecoPartes } from '../00-base/schemas';

export const ENDERECO_VAZIO: EnderecoPartes = { cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '' };

export const UFS = [
  'AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA', 'PB', 'PE', 'PI', 'PR', 'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO',
] as const;

const LIMITE = { cep: 9, logradouro: 160, numero: 20, complemento: 80, bairro: 80, cidade: 80, uf: 2 } as const satisfies Record<keyof EnderecoPartes, number>;

/** CEP com máscara 00000-000 enquanto digita. */
export function mascararCep(texto: string): string {
  const d = soDigitos(texto).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export const cepCompleto = (cep: string): boolean => soDigitos(cep).length === 8;

/** Corta cada parte no tamanho máximo e tira espaços das pontas. */
export function limparPartes(p: EnderecoPartes): EnderecoPartes {
  const corta = (k: keyof EnderecoPartes) => p[k].trim().slice(0, LIMITE[k]);
  return {
    cep: mascararCep(p.cep), logradouro: corta('logradouro'), numero: corta('numero'), complemento: corta('complemento'),
    bairro: corta('bairro'), cidade: corta('cidade'), uf: corta('uf').toUpperCase(),
  };
}

const CHAVES: readonly (keyof EnderecoPartes)[] = ['cep', 'logradouro', 'numero', 'complemento', 'bairro', 'cidade', 'uf'];

export const partesVazias = (p: EnderecoPartes): boolean => CHAVES.every((k) => p[k].trim() === '');

/** Texto completo, no jeito do contrato: "Rua X, nº 10 – ap. 2, Bairro, Campo Grande/MS, CEP 79000-000". */
export function enderecoEmTexto(partes: EnderecoPartes): string {
  const p = limparPartes(partes);
  const rua = [p.logradouro, p.numero ? `nº ${p.numero}` : ''].filter(Boolean).join(', ');
  const ruaCompleta = p.complemento ? `${rua} – ${p.complemento}` : rua;
  const cidade = [p.cidade, p.uf].filter(Boolean).join('/');
  return [ruaCompleta, p.bairro, cidade, cepCompleto(p.cep) ? `CEP ${p.cep}` : ''].filter(Boolean).join(', ');
}

/** As partes guardadas, se ainda montam o texto atual; senão, nada (cadastro antigo ou mudado por outro caminho). */
export function partesValidas(texto: string, partes: EnderecoPartes | undefined): EnderecoPartes | undefined {
  return partes && !partesVazias(partes) && enderecoEmTexto(partes) === texto ? partes : undefined;
}

export type ErroEndereco = Partial<Record<'cep' | 'logradouro' | 'numero' | 'cidade' | 'uf', string>>;

/** Endereço em branco passa (o cadastro pode ficar para depois); começado, precisa do básico para o contrato. */
export function validarEndereco(partes: EnderecoPartes): ErroEndereco {
  if (partesVazias(partes)) return {};
  const p = limparPartes(partes);
  const erros: { -readonly [K in keyof ErroEndereco]: string } = {};
  if (p.cep !== '' && !cepCompleto(p.cep)) erros.cep = 'CEP com 8 números.';
  if (p.logradouro === '') erros.logradouro = 'Informe a rua ou avenida.';
  if (p.numero === '') erros.numero = 'Informe o número.';
  if (p.cidade === '') erros.cidade = 'Informe a cidade.';
  if (!UFS.some((u) => u === p.uf)) erros.uf = 'UF';
  return erros;
}

/** Resposta da consulta de CEP (formato do ViaCEP) virando partes; null se o CEP não existe. */
export function partesDoCep(cep: string, resposta: unknown): Pick<EnderecoPartes, 'cep' | 'logradouro' | 'bairro' | 'cidade' | 'uf'> | null {
  if (typeof resposta !== 'object' || resposta === null || 'erro' in resposta) return null;
  const ler = (k: string): string => { const v: unknown = Object.entries(resposta).find(([c]) => c === k)?.[1]; return typeof v === 'string' ? v : ''; };
  const cidade = ler('localidade');
  if (cidade === '') return null;
  return { cep: mascararCep(cep), logradouro: ler('logradouro'), bairro: ler('bairro'), cidade, uf: ler('uf').toUpperCase() };
}

interface Lado { readonly texto: string; readonly partes: EnderecoPartes | undefined }

/** Partes preenchidas viram o texto; em branco, fica o que já estava (nada se perde). */
function lado(textoAtual: string, partesAtuais: EnderecoPartes | undefined, novas: EnderecoPartes): Lado {
  if (partesVazias(novas)) return { texto: textoAtual, partes: partesAtuais };
  const partes = limparPartes(novas);
  return { texto: enderecoEmTexto(partes), partes };
}

/** Aplica os endereços digitados ao cliente (residencial ou sede, e a obra, que pode ser o mesmo). */
export function comEndereco(c: Cliente, residencial: EnderecoPartes, obra: EnderecoPartes, mesmo: boolean): Cliente {
  const r = lado(c.endereco, c.enderecoPartes, residencial);
  const o = mesmo ? r : lado(c.enderecoObra, c.enderecoObraPartes, obra);
  return { ...c, endereco: r.texto, enderecoPartes: r.partes, enderecoObra: o.texto, enderecoObraPartes: o.partes };
}
