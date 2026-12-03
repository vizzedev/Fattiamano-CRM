/**
 * DMC:    FTT-30-80-00-310A
 * Título: Comercial › Fila e briefing › Ações: pedir, pegar, passar e devolver o orçamento; salvar briefing e modelo
 * BREX:   FTT-00-00-00-022A
 */
import { data } from '@/lib/formato';
import type { Negocio } from '../00-base/schemas';
import { alterarNegocio, auditar, definir, nomeDoNegocio, novaAtividade } from '../00-base/store';
import { limparModelo, type Briefing, type ModeloBriefing } from './briefing';

export interface Pedido {
  readonly descricao: string;
  readonly prazo: string;
}

const comNota = (n: Negocio, texto: string, autor: string): Negocio => ({ ...n, atividades: [novaAtividade(texto, autor, 'projeto'), ...n.atividades] });

export function pedirOrcamento(id: string, p: Pedido, autor: string): void {
  const quando = p.prazo ? ` Cliente espera ver até ${data(p.prazo)}.` : '';
  alterarNegocio(id, (n) => comNota({ ...n, pedido: { ...p, pedidoPor: autor, pedidoEm: new Date().toISOString() } }, `Pedido de orçamento: ${p.descricao}.${quando}`, autor));
  auditar(autor, 'Pedido de orçamento', nomeDoNegocio(id));
}

/** Quem pediu (ou a gestão) muda o que o cliente quer e o prazo. */
export function mudarPedido(id: string, p: Pedido, autor: string): void {
  alterarNegocio(id, (n) => (n.pedido ? comNota({ ...n, pedido: { ...n.pedido, ...p } }, 'Pedido de orçamento atualizado.', autor) : n));
}

/** Pegar para si, passar a outra pessoa (gestão) ou devolver à fila (projetista vazia). */
export function definirProjetista(id: string, projetista: string, autor: string): void {
  const texto = projetista === '' ? 'Pedido devolvido à fila.' : projetista === autor ? `${autor} pegou o orçamento.` : `Orçamento passado para ${projetista}.`;
  alterarNegocio(id, (n) => comNota({ ...n, projetista }, texto, autor));
  auditar(autor, 'Fila de orçamentos', `${nomeDoNegocio(id)}: ${texto}`);
}

/** Grava as respostas (salva a cada resposta; sem nota no histórico para não poluir). */
export function salvarBriefing(id: string, briefing: Omit<Briefing, 'atualizadoPor' | 'atualizadoEm'>, autor: string): void {
  const ambientes = briefing.ambientes.map((a) => ({ ...a, nome: a.nome.trim() || 'Ambiente' }));
  alterarNegocio(id, (n) => ({ ...n, briefing: { ...briefing, ambientes, atualizadoPor: autor, atualizadoEm: new Date().toISOString() } }));
}

/** null volta ao modelo de partida. O banco registra a auditoria. */
export function salvarModeloBriefing(modelo: ModeloBriefing | null, autor: string): void {
  definir((e) => ({ ...e, config: { ...e.config, modeloBriefing: modelo ? limparModelo(modelo) : undefined } }));
  auditar(autor, 'Modelo do briefing', modelo ? 'Perguntas do briefing alteradas.' : 'Voltou ao modelo de partida.');
}
