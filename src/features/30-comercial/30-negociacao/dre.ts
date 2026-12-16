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
/** Imposto sobre a venda; com nota parcial, só sobre a parte faturada. */
function linhaImposto(venda: number, impostoPct: number, nota: number): readonly [string, string, number] {
  const valor = (venda * impostoPct * nota) / 10_000;
  if (nota >= 100) return ['Imposto', `${impostoPct}% da venda`, valor];
  return ['Imposto', `${impostoPct.toLocaleString('pt-BR')}% sobre ${nota.toLocaleString('pt-BR')}% com nota`, valor];
}

/**
 * `notaFiscalPct`: faturamento parcial (pedido de 15/12, a confirmar): o imposto incide só sobre a parte da venda
 * que sai com nota fiscal. Sem valor, a nota é integral.
 */
export function dreDoNegocio(e: EntradaProposta, parametros: Parametros = PARAMETROS_PADRAO, faixaVendedora = '', notaFiscalPct = 100): Dre {
  const nota = Math.min(100, Math.max(0, notaFiscalPct));
  const p: Parametros = nota < 100 ? { ...parametros, impostoPct: (parametros.impostoPct * nota) / 100 } : parametros;
  const proposta = calcularProposta(e, p);
  const { custoFabrica: fab, negociado: venda } = proposta;
  const sobreFabrica = (rotulo: string, pct: number): readonly [string, string, number] => [rotulo, `${pct}% da fábrica`, (fab * pct) / 100];
  const sobreVenda = (rotulo: string, pct: number): readonly [string, string, number] => [rotulo, `${pct}% da venda`, (venda * pct) / 100];
  const rt = e.rtPct ?? p.comissaoArquitetoPct;
  const brutas = [
    ['Custo de fábrica', 'custo', fab] as const,
    sobreFabrica('Frete', p.fretePct),
    sobreFabrica('Montagem', p.montagemPct),
    linhaImposto(venda, parametros.impostoPct, nota),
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

export type Saude = 'saudavel' | 'atencao' | 'critica';

/** Margem líquida mínima para cada faixa de saúde do resultado (abaixo de 10% é crítica). */
export const FAIXAS_SAUDE = { saudavel: 20, atencao: 10 } as const;

/** Saúde do resultado da venda pela margem líquida: verde a partir de 20%, laranja de 10% a 20%, vermelho abaixo de 10% ou prejuízo. */
export function saudeDoResultado(margemPct: number): Saude {
  if (margemPct >= FAIXAS_SAUDE.saudavel) return 'saudavel';
  return margemPct >= FAIXAS_SAUDE.atencao ? 'atencao' : 'critica';
}
