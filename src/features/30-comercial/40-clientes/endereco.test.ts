/**
 * DMC:    FTT-30-40-50-700A
 * Título: Comercial › Clientes › Testes do endereço em partes
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { comEndereco, ENDERECO_VAZIO, enderecoEmTexto, mascararCep, partesDoCep, partesValidas, validarEndereco } from './endereco';

const CASA = { cep: '79046048', logradouro: ' Rua dos Jardins ', numero: '218', complemento: 'sala 04', bairro: 'Residencial Damha II', cidade: 'Campo Grande', uf: 'ms' };

describe('endereço em partes', () => {
  it('mascara o CEP enquanto digita', () => {
    expect([mascararCep('790'), mascararCep('790460'), mascararCep('79.046-048x9')]).toEqual(['790', '79046-0', '79046-048']);
  });

  it('monta o texto do contrato a partir das partes', () => {
    expect(enderecoEmTexto(CASA)).toBe('Rua dos Jardins, nº 218 – sala 04, Residencial Damha II, Campo Grande/MS, CEP 79046-048');
    expect(enderecoEmTexto({ ...ENDERECO_VAZIO, logradouro: 'Av. Afonso Pena', numero: 's/n', cidade: 'Campo Grande', uf: 'MS' })).toBe('Av. Afonso Pena, nº s/n, Campo Grande/MS');
  });

  it('as partes só valem enquanto montam o mesmo texto', () => {
    const texto = enderecoEmTexto(CASA);
    expect(partesValidas(texto, CASA)).toBe(CASA);
    expect(partesValidas('Rua mudada por outro caminho', CASA)).toBeUndefined();
    expect(partesValidas('', undefined)).toBeUndefined();
  });

  it('em branco passa; começado precisa do básico', () => {
    expect(validarEndereco(ENDERECO_VAZIO)).toEqual({});
    expect(validarEndereco(CASA)).toEqual({});
    expect(Object.keys(validarEndereco({ ...ENDERECO_VAZIO, cep: '7904' }))).toEqual(['cep', 'logradouro', 'numero', 'cidade', 'uf']);
  });

  it('lê a resposta da consulta de CEP', () => {
    const r = { cep: '79046-048', logradouro: 'Rua dos Jardins', bairro: 'Damha II', localidade: 'Campo Grande', uf: 'MS' };
    expect(partesDoCep('79046048', r)).toEqual({ cep: '79046-048', logradouro: 'Rua dos Jardins', bairro: 'Damha II', cidade: 'Campo Grande', uf: 'MS' });
    expect(partesDoCep('00000000', { erro: 'true' })).toBeNull();
    expect(partesDoCep('00000000', null)).toBeNull();
  });

  it('aplica ao cliente sem perder o texto antigo quando fica em branco', () => {
    const antigo = { id: 'c', tipoPessoa: 'pf' as const, nome: 'Ana', telefone: '67999990000', email: '', documento: '', endereco: 'Texto antigo', enderecoObra: 'Obra antiga', origem: 'loja' as const };
    expect(comEndereco(antigo, ENDERECO_VAZIO, ENDERECO_VAZIO, false)).toMatchObject({ endereco: 'Texto antigo', enderecoObra: 'Obra antiga' });
    const novo = comEndereco(antigo, CASA, ENDERECO_VAZIO, true);
    expect(novo.endereco).toBe(enderecoEmTexto(CASA));
    expect(novo.enderecoObra).toBe(novo.endereco);
    expect(novo.enderecoObraPartes).toEqual(novo.enderecoPartes);
  });
});
