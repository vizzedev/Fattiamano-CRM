/**
 * DMC:    FTT-40-00-15-200A
 * Título: Pós-venda › Base › Status de cada etapa (colunas do workspace da etapa)
 * BREX:   FTT-00-00-00-022A
 *
 * Como no comercial, cada etapa se abre em colunas por status. A obra entra na etapa no primeiro
 * status e anda entre eles por arraste; mudar de etapa continua sendo no funil.
 */
import type { EtapaPos, Obra } from './schemas';

export interface FaixaPos {
  readonly id: string;
  readonly rotulo: string;
}

const f = (id: string, rotulo: string): FaixaPos => ({ id, rotulo });

export const FAIXAS_POS: Readonly<Record<EtapaPos, readonly FaixaPos[]>> = {
  aguardando_entrada: [f('aguardando', 'Aguardando pagamento'), f('parcial', 'Entrada em parte'), f('paga', 'Entrada paga')],
  medicao: [f('agendar', 'A agendar'), f('agendada', 'Agendada'), f('medida', 'Medida')],
  conferencia_pi: [f('conferir', 'A conferir'), f('conferindo', 'Conferindo'), f('conferido', 'Conferido')],
  implantacao: [f('implantar', 'A implantar'), f('liberacao', 'Esperando liberação'), f('implantado', 'Implantado')],
  producao: [f('producao', 'Em produção'), f('pronto', 'Pronto para despacho')],
  frete: [f('contratar', 'Contratar frete'), f('caminho', 'A caminho'), f('chegou', 'Chegou')],
  entrega: [f('agendar', 'A agendar'), f('agendada', 'Agendada'), f('descarregado', 'Descarregado')],
  montagem: [f('equipe', 'Aguardando equipe'), f('montando', 'Montando'), f('concluida', 'Concluída')],
  vistoria: [f('agendar', 'A agendar'), f('termo', 'Termo pendente'), f('assinado', 'Termo assinado')],
  ajustes: [f('abertas', 'Pendências abertas'), f('visita', 'Em visita'), f('sem', 'Sem pendências')],
  finalizado: [f('encerrada', 'Encerrada')],
};

/** Status da obra dentro da etapa; sem um válido, o primeiro da etapa. */
export function faixaDaObra(o: Obra): string {
  const faixas = FAIXAS_POS[o.etapa];
  return faixas.find((x) => x.id === o.status)?.id ?? faixas[0]?.id ?? '';
}

export function rotuloDaFaixa(o: Obra): string {
  const id = faixaDaObra(o);
  return FAIXAS_POS[o.etapa].find((x) => x.id === id)?.rotulo ?? '';
}
