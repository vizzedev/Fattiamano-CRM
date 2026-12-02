/**
 * DMC:    FTT-30-70-70-200A
 * Título: Comercial › Gestão › Comissão da vendedora por faixa de venda no mês e RT dos arquitetos
 * BREX:   FTT-00-00-00-022A
 *
 * Faixas trazidas do app da equipe: abaixo de R$ 25 mil não há comissão; de R$ 25 mil a R$ 50 mil,
 * R$ 400 fixos; acima disso, um percentual sobre o total vendido no mês.
 */
import { arred } from '../30-negociacao/logic';

export interface FaixaComissao {
  readonly ate: number; // limite superior da faixa (R$), inclusivo
  readonly pct: number;
  readonly fixo: number;
  readonly rotulo: string;
}

export const FAIXAS_COMISSAO: readonly FaixaComissao[] = [
  { ate: 24999.99, pct: 0, fixo: 0, rotulo: 'Abaixo de R$ 25 mil' },
  { ate: 50000, pct: 0, fixo: 400, rotulo: 'R$ 25 mil a R$ 50 mil' },
  { ate: 100000, pct: 2.5, fixo: 0, rotulo: 'R$ 50 mil a R$ 100 mil' },
  { ate: 200000, pct: 3, fixo: 0, rotulo: 'R$ 100 mil a R$ 200 mil' },
  { ate: 300000, pct: 3.5, fixo: 0, rotulo: 'R$ 200 mil a R$ 300 mil' },
  { ate: Number.POSITIVE_INFINITY, pct: 4, fixo: 0, rotulo: 'Acima de R$ 300 mil' },
];

export function faixaDoTotal(total: number): FaixaComissao {
  return FAIXAS_COMISSAO.find((f) => total <= f.ate) ?? FAIXAS_COMISSAO[FAIXAS_COMISSAO.length - 1] ?? { ate: 0, pct: 0, fixo: 0, rotulo: '' };
}

export function comissaoDoTotal(total: number): number {
  if (!Number.isFinite(total) || total < 0) throw new RangeError('Total de vendas inválido.');
  const f = faixaDoTotal(total);
  return arred(f.fixo + (total * f.pct) / 100);
}

/** Uma venda fechada no mês: quem vendeu, valor negociado e RT do arquiteto, se houver. */
export interface VendaDoMes {
  readonly negocioId: string;
  readonly cliente: string;
  readonly vendedora: string;
  readonly arquiteto: string;
  readonly valor: number;
  readonly rtPct: number;
}

export interface LinhaVendedora {
  readonly vendedora: string;
  readonly contratos: number;
  readonly total: number;
  readonly faixa: FaixaComissao;
  readonly comissao: number;
}

export interface LinhaRt {
  readonly arquiteto: string;
  readonly cliente: string;
  readonly negocioId: string;
  readonly base: number;
  readonly rtPct: number;
  readonly valor: number;
}

export function comissoesPorVendedora(vendas: readonly VendaDoMes[]): LinhaVendedora[] {
  const nomes = [...new Set(vendas.map((v) => v.vendedora))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return nomes.map((vendedora) => {
    const dela = vendas.filter((v) => v.vendedora === vendedora);
    const total = arred(dela.reduce((s, v) => s + v.valor, 0));
    return { vendedora, contratos: dela.length, total, faixa: faixaDoTotal(total), comissao: comissaoDoTotal(total) };
  });
}

export function rtDosArquitetos(vendas: readonly VendaDoMes[]): LinhaRt[] {
  return vendas
    .filter((v) => v.arquiteto !== '' && v.rtPct > 0)
    .map((v) => ({ arquiteto: v.arquiteto, cliente: v.cliente, negocioId: v.negocioId, base: v.valor, rtPct: v.rtPct, valor: arred((v.valor * v.rtPct) / 100) }));
}
