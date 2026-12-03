/**
 * DMC:    FTT-30-30-60-200A
 * Título: Comercial › Negociação › DRE do negócio
 * BREX:   FTT-00-00-00-022A
 */
import { arred, calcularProposta, PARAMETROS_PADRAO, type EntradaProposta, type Parametros, type Proposta } from './logic';

export interface LinhaDre {
  readonly rotulo: string;
  readonly base: string;
  readonly valor: number;
  readonly pctVenda: number;
}

export interface Dre {
  readonly proposta: Proposta;
  readonly linhas: readonly LinhaDre[];
  readonly lucro: number;
  readonly margemPct: number;
  readonly markupEfetivo: number;
  readonly coberturaFabricaPct: number;
}

/** `faixaVendedora`: quando a comissão da vendedora vem da faixa do mês, o texto que explica a base. */
export function dreDoNegocio(e: EntradaProposta, p: Parametros = PARAMETROS_PADRAO, faixaVendedora = ''): Dre {
  const proposta = calcularProposta(e, p);
  const { custoFabrica: fab, negociado: venda } = proposta;
  const sobreFabrica = (rotulo: string, pct: number): readonly [string, string, number] => [rotulo, `${pct}% da fábrica`, (fab * pct) / 100];
  const sobreVenda = (rotulo: string, pct: number): readonly [string, string, number] => [rotulo, `${pct}% da venda`, (venda * pct) / 100];
  const rt = e.rtPct ?? p.comissaoArquitetoPct;
  const brutas = [
    ['Custo de fábrica', 'custo', fab] as const,
    sobreFabrica('Frete', p.fretePct),
    sobreFabrica('Montagem', p.montagemPct),
    sobreVenda('Imposto', p.impostoPct),
    sobreVenda('Operacional', p.operacionalPct),
    sobreVenda('Comissão projetista', p.comissaoProjetistaPct),
    sobreVenda('Comissão gerente', p.comissaoGerentePct),
    faixaVendedora ? ['Comissão vendedora', `${p.comissaoVendedoraPct.toLocaleString('pt-BR')}% (${faixaVendedora})`, (venda * p.comissaoVendedoraPct) / 100] as const : sobreVenda('Comissão vendedora', p.comissaoVendedoraPct),
    ...(e.comArquiteto ? [sobreVenda('RT do arquiteto', rt)] : []),
  ];
  const linhas = brutas.map(([rotulo, base, valor]): LinhaDre => ({ rotulo, base, valor: arred(valor), pctVenda: venda > 0 ? arred((valor / venda) * 100) : 0 }));
  return {
    proposta, linhas, lucro: proposta.lucro, margemPct: proposta.margemPct,
    markupEfetivo: fab > 0 ? Math.round((venda / fab) * 10_000) / 10_000 : 0,
    coberturaFabricaPct: fab > 0 ? arred((proposta.entrada / fab) * 100) : 0,
  };
}
