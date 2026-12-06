/**
 * DMC:    FTT-50-00-10-200A
 * Título: Financeiro › Base › Lançamentos de exemplo a partir das obras (a receber, a pagar e as datas do dia 5)
 * BREX:   FTT-00-00-00-022A
 *
 * Fase 0: as regras abaixo seguem as recomendações do plano onde ainda falta decisão (perguntas 9, 15 e 16).
 */
import { dia5DoMesSeguinte, somarDias, valorMontagem, type Obra } from '@/features/40-pos-venda';

export type Tipo = 'receber' | 'pagar';

export const CATEGORIAS = ['Entrada', 'Saldo', 'Fábrica', 'Frete', 'Montagem', 'Comissão vendedora', 'RT arquiteto', 'Comissão projetistas'] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export interface Lancamento {
  readonly id: string;
  readonly tipo: Tipo;
  readonly categoria: Categoria;
  readonly obraId: string;
  readonly cliente: string;
  readonly codigo: string;
  readonly descricao: string;
  readonly valor: number;
  readonly vencimento: string;
  readonly pagoEm?: string;
}

/** Percentuais do exemplo: frete 13% do custo de fábrica, vendedora 3% (faixa), RT 10%, projetistas 2% divididos entre 3. */
export const PCT = { frete: 13, vendedora: 3, rt: 10, projetistas: 2 } as const;

const centavos = (v: number): number => Math.round(v * 100) / 100;
const pct = (base: number, p: number): number => centavos((base * p) / 100);

function base(o: Obra, tipo: Tipo, categoria: Categoria, sufixo: string): Pick<Lancamento, 'id' | 'tipo' | 'categoria' | 'obraId' | 'cliente' | 'codigo'> {
  return { id: `${o.id}:${categoria}:${sufixo}`, tipo, categoria, obraId: o.id, cliente: o.cliente, codigo: o.codigo };
}

interface Serie { readonly total: number; readonly vezes: number; readonly pagas: number; readonly inicio: number }

function parcelas(o: Obra, categoria: 'Entrada' | 'Saldo', { total, vezes, pagas, inicio }: Serie): Lancamento[] {
  return Array.from({ length: vezes }, (_, i) => {
    const vencimento = somarDias(o.assinadoEm, 30 * (inicio + i));
    return {
      ...base(o, 'receber', categoria, String(i + 1)), descricao: `${categoria} ${i + 1}/${vezes}`,
      valor: centavos(total / vezes), vencimento, ...(i < pagas ? { pagoEm: vencimento } : {}),
    };
  });
}

/** Data em que a entrada ficou quitada (vencimento da última parcela), ou null se ainda falta. */
export function entradaQuitadaEm(o: Obra): string | null {
  return o.entradaPagas >= o.entradaVezes ? somarDias(o.assinadoEm, 30 * (o.entradaVezes - 1)) : null;
}

function pagoSeVenceu(vencimento: string, hoje: string): { readonly pagoEm?: string } {
  return vencimento < hoje ? { pagoEm: vencimento } : {};
}

function daFabrica(o: Obra, hoje: string): Lancamento[] {
  return o.pedidos.filter((p) => p.situacao !== 'rascunho').map((p) => {
    const vencimento = p.implantadoEm ?? somarDias(o.assinadoEm, 20);
    return { ...base(o, 'pagar', 'Fábrica', p.numero), descricao: `Pedido ${p.numero}`, valor: p.custo, vencimento, ...pagoSeVenceu(vencimento, hoje) };
  });
}

function doFrete(o: Obra, hoje: string): Lancamento[] {
  if (!o.frete) return [];
  const vencimento = dia5DoMesSeguinte(o.frete.chegada ?? o.frete.previsao);
  return [{ ...base(o, 'pagar', 'Frete', '1'), descricao: `${o.frete.transportadora} (${PCT.frete}% da fábrica)`, valor: pct(o.custoFabrica, PCT.frete), vencimento, ...pagoSeVenceu(vencimento, hoje) }];
}

function daMontagem(o: Obra, hoje: string): Lancamento[] {
  return o.ambientes.flatMap((a) => {
    if (!a.concluidoEm) return [];
    const vencimento = dia5DoMesSeguinte(a.concluidoEm);
    return [{ ...base(o, 'pagar', 'Montagem', a.nome), descricao: `${a.nome} · ${a.equipe ?? 'equipe'}`, valor: valorMontagem(a), vencimento, ...pagoSeVenceu(vencimento, hoje) }];
  });
}

function dasComissoes(o: Obra, hoje: string): Lancamento[] {
  const quitada = entradaQuitadaEm(o);
  const lista: Lancamento[] = [];
  if (quitada) {
    const venc = dia5DoMesSeguinte(quitada);
    lista.push({ ...base(o, 'pagar', 'Comissão vendedora', '1'), descricao: `${o.vendedora} (${PCT.vendedora}%, exemplo)`, valor: pct(o.valorContrato, PCT.vendedora), vencimento: venc, ...pagoSeVenceu(venc, hoje) });
    if (o.arquiteto) lista.push({ ...base(o, 'pagar', 'RT arquiteto', '1'), descricao: `${o.arquiteto} (${PCT.rt}%)`, valor: pct(o.valorContrato, PCT.rt), vencimento: venc, ...pagoSeVenceu(venc, hoje) });
  }
  const implantado = o.pedidos.find((p) => p.implantadoEm)?.implantadoEm;
  if (implantado) {
    const venc = dia5DoMesSeguinte(implantado);
    lista.push({ ...base(o, 'pagar', 'Comissão projetistas', '1'), descricao: `Projetistas (${PCT.projetistas}% ÷ 3)`, valor: pct(o.valorContrato, PCT.projetistas), vencimento: venc, ...pagoSeVenceu(venc, hoje) });
  }
  return lista;
}

/** Todos os lançamentos das obras, por vencimento. */
export function gerarLancamentos(obras: readonly Obra[], hoje: string): readonly Lancamento[] {
  return obras.flatMap((o) => [
    ...parcelas(o, 'Entrada', { total: o.entrada, vezes: o.entradaVezes, pagas: o.entradaPagas, inicio: 0 }),
    ...parcelas(o, 'Saldo', { total: o.valorContrato - o.entrada, vezes: o.saldoVezes, pagas: o.saldoPagas, inicio: o.entradaVezes }),
    ...daFabrica(o, hoje), ...doFrete(o, hoje), ...daMontagem(o, hoje), ...dasComissoes(o, hoje),
  ]).sort((a, b) => a.vencimento.localeCompare(b.vencimento));
}

export type Situacao = 'pago' | 'atrasado' | 'aberto';

export function situacao(l: Lancamento, hoje: string): Situacao {
  if (l.pagoEm) return 'pago';
  return l.vencimento < hoje ? 'atrasado' : 'aberto';
}

export interface ResumoMes {
  readonly receberPrevisto: number;
  readonly recebido: number;
  readonly pagarPrevisto: number;
  readonly pago: number;
}

/** Caixa do mês "AAAA-MM": previsto pelo vencimento, realizado pela data de pagamento. */
export function resumoDoMes(lancs: readonly Lancamento[], mes: string): ResumoMes {
  const soma = (f: (l: Lancamento) => boolean) => centavos(lancs.filter(f).reduce((s, l) => s + l.valor, 0));
  return {
    receberPrevisto: soma((l) => l.tipo === 'receber' && l.vencimento.startsWith(mes)),
    recebido: soma((l) => l.tipo === 'receber' && (l.pagoEm ?? '').startsWith(mes)),
    pagarPrevisto: soma((l) => l.tipo === 'pagar' && l.vencimento.startsWith(mes)),
    pago: soma((l) => l.tipo === 'pagar' && (l.pagoEm ?? '').startsWith(mes)),
  };
}

/** Meses que têm algum lançamento, em ordem. */
export function mesesDe(lancs: readonly Lancamento[]): readonly string[] {
  return [...new Set(lancs.map((l) => l.vencimento.slice(0, 7)))].sort();
}
