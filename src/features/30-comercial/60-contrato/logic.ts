/**
 * DMC:    FTT-30-60-10-200A
 * Título: Comercial › Contrato › Forma de pagamento, data e memorial (Anexo 01)
 * BREX:   FTT-00-00-00-022A
 */
import { brl, data } from '@/lib/formato';
import { reaisPorExtenso } from '@/lib/extenso';
import type { Ambiente, ContaBancaria } from '../00-base/schemas';
import { arred, type ModalidadeSaldo } from '../30-negociacao/logic';
import type { Parcela } from '../30-negociacao/pagamento';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** "2026-11-28" → "28 de novembro de 2026". */
export function dataPorExtenso(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  if (a === undefined || m === undefined || d === undefined || Number.isNaN(a + m + d)) throw new RangeError(`Data inválida: ${iso}`);
  return `${d} de ${MESES[m - 1] ?? ''} de ${a}`;
}

export const valorComExtenso = (v: number): string => `${brl(v)} (${reaisPorExtenso(v)})`;

function dadosConta(c: ContaBancaria | undefined): string[] {
  if (!c) return ['Conta a definir'];
  return [`Banco: ${c.banco}`, `Agência: ${c.agencia}`, `Conta: ${c.conta}`, `Nome: ${c.titular}`, `CPF/CNPJ: ${c.documento}`];
}

function linhasEntrada(entrada: readonly Parcela[]): string[] {
  if (entrada.length === 1) {
    const e = entrada[0];
    return e ? [`**Entrada (Ato da assinatura)** - ${valorComExtenso(e.valor)} no dia da assinatura do contrato, na seguinte conta:`] : [];
  }
  return entrada.map((e) => `**Entrada ${e.numero}/${entrada.length}** - ${valorComExtenso(e.valor)}, com vencimento em ${data(e.vencimento)}${e.numero === 1 ? ' (ato da assinatura)' : ''};`);
}

/** Itens da cláusula 2.3, com a conta de destino de cada grupo. */
export function formaDePagamento(parcelas: readonly Parcela[], contas: readonly ContaBancaria[], modalidade: ModalidadeSaldo): string[] {
  const conta = (id: string | undefined): ContaBancaria | undefined => contas.find((c) => c.id === id);
  const entrada = parcelas.filter((p) => p.grupo === 'entrada');
  const saldo = parcelas.filter((p) => p.grupo === 'saldo');
  const linhas = [...linhasEntrada(entrada)];
  if (entrada.length > 1) linhas.push('Na seguinte conta:');
  linhas.push(...dadosConta(conta(entrada[0]?.contaId)));
  const primeira = saldo[0];
  const ultima = saldo[saldo.length - 1];
  if (primeira && ultima) {
    const iguais = saldo.slice(0, -1).every((p) => p.valor === primeira.valor);
    const ultimaDiferente = ultima.valor !== primeira.valor ? `, sendo a última de ${valorComExtenso(ultima.valor)}` : '';
    const qtd = saldo.length === 1 ? '1 parcela' : `${saldo.length} parcelas mensais`;
    const valor = iguais ? `${qtd} de ${valorComExtenso(primeira.valor)}${ultimaDiferente}` : `${qtd} totalizando ${valorComExtenso(arred(saldo.reduce((s, p) => s + p.valor, 0)))}`;
    const periodo = saldo.length === 1 ? `em ${data(primeira.vencimento)}` : `de ${data(primeira.vencimento)} a ${data(ultima.vencimento)}`;
    // No cartão o pagamento passa pela maquininha da loja: não há conta bancária para informar.
    if (modalidade === 'cartao') linhas.push(`**Saldo** - ${valor}, no cartão de crédito, ${periodo}.`);
    else linhas.push(`**Saldo** - ${valor}, por Pix ou transferência, ${periodo}, na seguinte conta:`, ...dadosConta(conta(primeira.contaId)));
  }
  return linhas;
}

export interface ItemMemorial {
  readonly ambiente: Ambiente;
  readonly valor: number;
}

/** Reparte o valor negociado entre os ambientes ativos (proporcional à tabela; a última linha fecha os centavos). */
export function memorial(ambientes: readonly Ambiente[], negociado: number): ItemMemorial[] {
  const ativos = ambientes.filter((a) => a.ativo);
  const custo = ativos.reduce((s, a) => s + a.custoFabrica, 0);
  if (custo <= 0) return [];
  let acumulado = 0;
  return ativos.map((a, i) => {
    const valor = i === ativos.length - 1 ? arred(negociado - acumulado) : arred((negociado * a.custoFabrica) / custo);
    acumulado = arred(acumulado + valor);
    return { ambiente: a, valor };
  });
}
