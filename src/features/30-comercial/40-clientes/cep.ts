/**
 * DMC:    FTT-30-40-50-300A
 * Título: Comercial › Clientes › Consulta de CEP (ViaCEP) para preencher rua, bairro e cidade
 * BREX:   FTT-00-00-00-022A
 */
import { soDigitos } from '@/lib/mascaras';
import { cepCompleto, partesDoCep } from './endereco';

const ESPERA_MS = 6000;

export type ResultadoCep = ReturnType<typeof partesDoCep>;

/** Busca o CEP; null se não existir. Lança erro se a consulta não responder (sem rede, serviço fora). */
export async function buscarCep(cep: string, sinal?: AbortSignal): Promise<ResultadoCep> {
  if (!cepCompleto(cep)) return null;
  const tempo = AbortSignal.timeout(ESPERA_MS);
  const resposta = await fetch(`https://viacep.com.br/ws/${soDigitos(cep)}/json/`, { signal: sinal ? AbortSignal.any([sinal, tempo]) : tempo });
  if (resposta.status === 400) return null;
  if (!resposta.ok) throw new Error(`Consulta de CEP respondeu ${resposta.status}.`);
  const corpo: unknown = await resposta.json();
  return partesDoCep(cep, corpo);
}
