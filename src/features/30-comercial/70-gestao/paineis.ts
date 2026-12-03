/**
 * DMC:    FTT-30-70-90-200A
 * Título: Comercial › Gestão › Painéis de gestão (carteira, contratos, bloqueios, valor por etapa e por pessoa)
 * BREX:   FTT-00-00-00-022A
 *
 * Funções puras: recebem os negócios e uma função que dá o valor negociado de cada um.
 */
import { ETAPAS_PLANEJADOS, type Etapa, type Negocio } from '../00-base/schemas';

export type ValorDe = (n: Negocio) => number;

export interface Resumo {
  readonly abertos: number;
  readonly carteira: number;
  readonly contratosMes: number;
  readonly valorContratosMes: number;
  readonly ticketMedio: number;
  readonly bloqueados: number;
  readonly conversaoPct: number; // ganhos sobre ganhos + perdidos
}

export interface LinhaEtapa { readonly etapa: Etapa; readonly qtd: number; readonly valor: number }
export interface LinhaPessoa { readonly nome: string; readonly abertos: number; readonly carteira: number; readonly contratos: number; readonly vendido: number }

const pct = (parte: number, todo: number): number => (todo === 0 ? 0 : Math.round((parte / todo) * 1000) / 10);
const doMes = (n: Negocio, mes: string): boolean => n.situacao !== 'perdido' && (n.contrato?.emitidoEm.startsWith(mes) ?? false);

/** Números do topo do painel; `mes` no formato AAAA-MM. */
export function resumoDaCarteira(negocios: readonly Negocio[], valorDe: ValorDe, mes: string): Resumo {
  const abertos = negocios.filter((n) => n.situacao === 'aberto');
  const fechados = negocios.filter((n) => doMes(n, mes));
  const valorContratosMes = fechados.reduce((s, n) => s + valorDe(n), 0);
  const ganhos = negocios.filter((n) => n.situacao === 'ganho').length;
  const perdidos = negocios.filter((n) => n.situacao === 'perdido').length;
  return {
    abertos: abertos.length,
    carteira: abertos.reduce((s, n) => s + valorDe(n), 0),
    contratosMes: fechados.length,
    valorContratosMes,
    ticketMedio: fechados.length === 0 ? 0 : Math.round(valorContratosMes / fechados.length),
    bloqueados: abertos.filter((n) => n.bloqueio).length,
    conversaoPct: pct(ganhos, ganhos + perdidos),
  };
}

/** Quantidade e valor dos negócios abertos em cada etapa, na ordem do funil. */
export function valorPorEtapa(negocios: readonly Negocio[], valorDe: ValorDe): LinhaEtapa[] {
  const abertos = negocios.filter((n) => n.situacao === 'aberto');
  return ETAPAS_PLANEJADOS.map((etapa) => {
    const da = abertos.filter((n) => n.etapa === etapa);
    return { etapa, qtd: da.length, valor: da.reduce((s, n) => s + valorDe(n), 0) };
  });
}

/** Carteira aberta e vendas do mês por vendedora, da maior carteira para a menor. */
export function valorPorPessoa(negocios: readonly Negocio[], valorDe: ValorDe, mes: string): LinhaPessoa[] {
  const nomes = [...new Set(negocios.map((n) => n.vendedora).filter((v) => v !== ''))];
  return nomes
    .map((nome) => {
      const dela = negocios.filter((n) => n.vendedora === nome);
      const abertos = dela.filter((n) => n.situacao === 'aberto');
      const vendas = dela.filter((n) => doMes(n, mes));
      return { nome, abertos: abertos.length, carteira: abertos.reduce((s, n) => s + valorDe(n), 0), contratos: vendas.length, vendido: vendas.reduce((s, n) => s + valorDe(n), 0) };
    })
    .sort((a, b) => b.carteira - a.carteira || a.nome.localeCompare(b.nome));
}
