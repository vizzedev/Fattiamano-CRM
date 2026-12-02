/**
 * DMC:    FTT-30-00-00-200A
 * Título: Comercial › Base › Regras do funil (etapas, alertas)
 * BREX:   FTT-00-00-00-022A
 */
import { ETAPAS_PLANEJADOS, ETAPAS_SOLTOS, type Etapa, type Negocio, type TipoNegocio } from './schemas';

export const DIAS_ALERTA_PARADO = 3;
const ETAPAS_COM_ALERTA: ReadonlySet<Etapa> = new Set<Etapa>(['contato', 'devolutiva', 'retorno', 'envio_proposta']);
const MS_DIA = 86_400_000;

export function etapasDoTipo(tipo: TipoNegocio): readonly Etapa[] {
  return tipo === 'planejados' ? ETAPAS_PLANEJADOS : ETAPAS_SOLTOS;
}

export function diasEntre(deIso: string, ateIso: string): number {
  const de = Date.parse(deIso);
  const ate = Date.parse(ateIso);
  if (Number.isNaN(de) || Number.isNaN(ate)) throw new RangeError('Data inválida.');
  return Math.floor((ate - de) / MS_DIA);
}

export type Alerta = { readonly tipo: 'parado'; readonly dias: number } | { readonly tipo: 'aprovacao' } | { readonly tipo: 'atrasado' };

/** Alerta principal de um negócio aberto, ou null. */
export function alertaDoNegocio(negocio: Negocio, hojeIso: string): Alerta | null {
  if (negocio.situacao !== 'aberto') return null;
  if (negocio.aprovacao?.situacao === 'pendente') return { tipo: 'aprovacao' };
  if (negocio.proximoContato < hojeIso.slice(0, 10)) return { tipo: 'atrasado' };
  const dias = diasEntre(negocio.ultimoContato, hojeIso);
  if (ETAPAS_COM_ALERTA.has(negocio.etapa) && dias >= DIAS_ALERTA_PARADO) return { tipo: 'parado', dias };
  return null;
}

export type ResultadoMudanca = { readonly ok: true } | { readonly ok: false; readonly motivo: string };

/** Confere se o negócio pode ir para a etapa pedida. */
export function podeMoverPara(negocio: Negocio, destino: Etapa): ResultadoMudanca {
  if (!etapasDoTipo(negocio.tipo).includes(destino)) {
    return { ok: false, motivo: 'Esta etapa não existe neste funil.' };
  }
  if (destino === 'fechamento' && negocio.ambientes.filter((a) => a.ativo).length === 0) {
    return { ok: false, motivo: 'Para fechar, o negócio precisa de uma proposta com ambientes.' };
  }
  if (destino === 'fechamento' && negocio.aprovacao?.situacao === 'pendente') {
    return { ok: false, motivo: 'Há um desconto esperando aprovação. Resolva antes de fechar.' };
  }
  return { ok: true };
}

/** Desconto liberado para emitir orçamento e contrato. */
export function descontoLiberado(negocio: Negocio, aprovaAte: (pct: number) => boolean): boolean {
  if (aprovaAte(negocio.descontoPct)) return true;
  const ap = negocio.aprovacao;
  return ap?.situacao === 'aprovada' && ap.descontoPct >= negocio.descontoPct;
}
