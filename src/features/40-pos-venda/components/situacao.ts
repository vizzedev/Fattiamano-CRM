/**
 * DMC:    FTT-40-10-25-200A
 * Título: Pós-venda › Funil › Situação curta da obra em cada etapa, quem cuida e a data que importa
 * BREX:   FTT-00-00-00-022A
 */
import { cobertura, fimDosAjustes, parada, progressoMontagem } from '../logic';
import { RESPONSAVEL_ETAPA_POS, type EtapaPos, type Obra } from '../schemas';

export type TomSituacao = 'neutro' | 'primaria' | 'petroleo' | 'alerta' | 'sucesso' | 'erro';

export const TOM_SITUACAO: Readonly<Record<TomSituacao, string>> = {
  neutro: 'bg-borda/60 text-texto', primaria: 'bg-primaria-suave text-primaria-escura', petroleo: 'bg-petroleo/15 text-petroleo',
  alerta: 'bg-alerta/15 text-alerta', sucesso: 'bg-sucesso/15 text-sucesso', erro: 'bg-erro/10 text-erro',
};

interface Situacao { readonly texto: string; readonly tom: TomSituacao }

function daCobertura(o: Obra): Situacao {
  const c = cobertura(o);
  return { texto: `Entrada ${c.pct}% da fábrica`, tom: c.tom };
}

function daMontagem(o: Obra): Situacao {
  const p = progressoMontagem(o);
  return { texto: `${p.feitos} de ${p.total} montados`, tom: p.feitos === p.total ? 'sucesso' : 'petroleo' };
}

const SITUACAO: Readonly<Record<EtapaPos, (o: Obra) => Situacao>> = {
  aguardando_entrada: daCobertura,
  medicao: () => ({ texto: 'A medir', tom: 'primaria' }),
  conferencia_pi: () => ({ texto: 'Conferindo o PI', tom: 'primaria' }),
  implantacao: daCobertura,
  producao: () => ({ texto: 'Na fábrica', tom: 'petroleo' }),
  frete: (o) => (o.frete ? { texto: 'A caminho', tom: 'petroleo' } : { texto: 'Sem transportadora', tom: 'alerta' }),
  entrega: daMontagem,
  montagem: daMontagem,
  vistoria: (o) => (o.termo ? { texto: 'Termo registrado', tom: 'sucesso' } : { texto: 'Falta o termo', tom: 'alerta' }),
  ajustes: (o) => ({ texto: `${o.posObra.filter((p) => !p.feito).length} pendências`, tom: 'neutro' }),
  finalizado: () => ({ texto: 'Encerrada', tom: 'sucesso' }),
};

export function situacaoDaObra(o: Obra): Situacao {
  return parada(o) ? { texto: 'Parada', tom: 'erro' } : SITUACAO[o.etapa](o);
}

/** Nome de quem cuida da obra agora: a pessoa quando há uma, senão o papel da etapa. */
export function quemCuida(o: Obra): string {
  if (o.etapa === 'medicao') return o.projetista;
  if (o.etapa === 'aguardando_entrada') return o.vendedora;
  if (o.etapa === 'entrega' || o.etapa === 'montagem') return o.ambientes.find((a) => a.situacao !== 'concluido')?.equipe ?? RESPONSAVEL_ETAPA_POS[o.etapa];
  return RESPONSAVEL_ETAPA_POS[o.etapa];
}

type DataDaEtapa = { readonly rotulo: string; readonly data: string } | null;

const comData = (rotulo: string, d: string | undefined): DataDaEtapa => (d ? { rotulo, data: d } : null);

const proximaMontagem = (o: Obra): DataDaEtapa => comData('Próxima montagem', o.ambientes.find((a) => a.situacao !== 'concluido' && a.agendadoPara)?.agendadoPara);

const DATA_DA_ETAPA: Partial<Record<EtapaPos, (o: Obra) => DataDaEtapa>> = {
  producao: (o) => comData('Despacho previsto', o.pedidos.find((p) => p.previsaoDespacho && p.situacao !== 'entregue')?.previsaoDespacho),
  frete: (o) => comData('Chega', o.frete?.previsao),
  entrega: proximaMontagem,
  montagem: proximaMontagem,
  ajustes: (o) => comData('Ajustes até', fimDosAjustes(o) ?? undefined),
};

/** A data que importa no cartão: despacho, chegada do frete, próxima montagem ou fim dos ajustes. */
export function dataDaEtapa(o: Obra): DataDaEtapa {
  return DATA_DA_ETAPA[o.etapa]?.(o) ?? null;
}
