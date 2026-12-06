/**
 * DMC:    FTT-40-00-30-200A
 * Título: Pós-venda › Base › Regras da obra: cobertura da entrada, saldo na fábrica, montagem e datas do dia 5
 * BREX:   FTT-00-00-00-022A
 */
import { ETAPAS_POS, type AmbienteObra, type EtapaPos, type Obra, type PedidoFabrica } from './schemas';

/** Dia do mês em que a loja paga comissões, montagem, frete e RT (pedido do usuário de teste). */
export const DIA_DE_PAGAMENTO = 5;

/** Parte da entrada já recebida, em R$ (parcelas iguais). */
export function entradaRecebida(o: Obra): number {
  if (o.entradaVezes <= 0) return 0;
  return Math.round((o.entrada / o.entradaVezes) * Math.min(o.entradaPagas, o.entradaVezes) * 100) / 100;
}

export type TomCobertura = 'sucesso' | 'alerta' | 'erro';

export interface Cobertura {
  readonly recebido: number;
  readonly custo: number;
  /** Recebido ÷ custo de fábrica, em %. */
  readonly pct: number;
  readonly tom: TomCobertura;
}

/** Entrada recebida contra o custo de fábrica: verde cobre, amarelo a partir de 80%, vermelho abaixo. */
export function cobertura(o: Obra): Cobertura {
  const recebido = entradaRecebida(o);
  const pct = o.custoFabrica > 0 ? Math.floor((recebido / o.custoFabrica) * 100) : 100;
  const tom: TomCobertura = pct >= 100 ? 'sucesso' : pct >= 80 ? 'alerta' : 'erro';
  return { recebido, custo: o.custoFabrica, pct, tom };
}

const ENVIADO: ReadonlySet<PedidoFabrica['situacao']> = new Set(['enviado', 'confirmado', 'producao', 'despachado', 'entregue']);

/** Custo dos pedidos que já foram à fábrica (rascunho não conta). */
export function custoEnviado(o: Obra): number {
  return o.pedidos.filter((p) => ENVIADO.has(p.situacao)).reduce((s, p) => s + p.custo, 0);
}

/**
 * Saldo do cliente na fábrica: quanto da entrada recebida ainda não virou pedido.
 * Positivo = crédito do cliente (só a diretoria libera usar em outro cliente); negativo = a loja adiantou.
 */
export function saldoNaFabrica(o: Obra): number {
  return Math.round((entradaRecebida(o) - custoEnviado(o)) * 100) / 100;
}

export interface Progresso {
  readonly feitos: number;
  readonly total: number;
}

export function progressoMontagem(o: Obra): Progresso {
  return { feitos: o.ambientes.filter((a) => a.situacao === 'concluido').length, total: o.ambientes.length };
}

/** "2026-12-04" → "2027-01-05": o dia 5 do mês seguinte ao do evento. */
export function dia5DoMesSeguinte(iso: string): string {
  const ano = Number(iso.slice(0, 4));
  const mes = Number(iso.slice(5, 7));
  const proxAno = mes === 12 ? ano + 1 : ano;
  const proxMes = mes === 12 ? 1 : mes + 1;
  return `${proxAno}-${String(proxMes).padStart(2, '0')}-0${DIA_DE_PAGAMENTO}`;
}

/** Soma dias a uma data "AAAA-MM-DD". */
export function somarDias(iso: string, dias: number): string {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function obrasDaEtapa(obras: readonly Obra[], etapa: EtapaPos): readonly Obra[] {
  return obras.filter((o) => o.etapa === etapa);
}

/** Etapa seguinte do funil (a última fica onde está). */
export function proximaEtapa(etapa: EtapaPos): EtapaPos {
  const i = ETAPAS_POS.indexOf(etapa);
  return ETAPAS_POS[Math.min(i + 1, ETAPAS_POS.length - 1)] ?? etapa;
}

/** Alerta de parado do pós-venda: mais dias na etapa que o combinado no comercial. */
export const DIAS_PARADO = 7;

export function parada(o: Obra): boolean {
  return o.etapa !== 'finalizado' && o.diasNaEtapa > DIAS_PARADO;
}

/** Data em que a obra entra no funil de pós-obra (60 dias depois do termo). */
export function fimDosAjustes(o: Obra): string | null {
  return o.termo ? somarDias(o.termo.em, 60) : null;
}

/** Percentual da montagem sobre a nota fiscal do ambiente (decidido 04/12: editável em Parâmetros). */
export const MONTAGEM_PCT = 5;

export function valorMontagem(a: AmbienteObra): number {
  return Math.round(a.valorNf * MONTAGEM_PCT) / 100;
}
