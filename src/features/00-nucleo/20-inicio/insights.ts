/**
 * DMC:    FTT-00-40-20-200A
 * Título: Núcleo › Início › Dicas de uso que se alternam na tela inicial
 * BREX:   FTT-00-00-00-022A
 */
import type { Papel } from '@/features/10-acesso';

export interface Dica {
  readonly titulo: string;
  readonly texto: string;
  /** Papéis que veem a dica; vazio = todos. */
  readonly papeis: readonly Papel[];
}

const COMERCIAL: readonly Papel[] = ['diretoria', 'gerente_comercial', 'vendedor', 'projetista', 'gerente_projetos', 'supervisao_tecnica'];
const GESTAO: readonly Papel[] = ['diretoria', 'gerente_comercial'];

export const DICAS: readonly Dica[] = [
  { titulo: 'Menu por áreas', texto: 'Passe o mouse sobre Comercial ou Configurações para ver as opções da área.', papeis: [] },
  { titulo: 'Para fazer hoje', texto: 'No topo do funil fica a lista do que vence hoje: visitas, confirmações e cards parados.', papeis: COMERCIAL },
  { titulo: 'Arraste os cards', texto: 'No funil, arraste um card para outra coluna ou use Recuar e Avançar dentro dele.', papeis: COMERCIAL },
  { titulo: 'Card parado', texto: 'Um card sem movimento há 3 dias ganha borda vermelha. Registre o contato para tirar o alerta.', papeis: COMERCIAL },
  { titulo: 'Agendamento é status', texto: 'Visita, briefing e apresentação ficam como status dentro da etapa: a agendar, agendada, confirmada, realizada.', papeis: COMERCIAL },
  { titulo: 'Desconto acima da alçada', texto: 'O pedido de aprovação vai sozinho para quem pode aprovar. Acompanhe em Orçamentos e Contratos › Aprovações.', papeis: COMERCIAL },
  { titulo: 'Rotina & Tarefas', texto: 'Use a pauta da reunião para revisar bloqueios e pendências com a equipe.', papeis: GESTAO },
  { titulo: 'Painéis de gestão', texto: 'Veja a carteira aberta por etapa e por vendedor(a), e os contratos do mês.', papeis: GESTAO },
  { titulo: 'Menu recolhido', texto: 'A seta no topo do menu recolhe a barra lateral e o app lembra a sua escolha.', papeis: [] },
  { titulo: 'Avisos', texto: 'Recados da diretoria aparecem no mural aqui da tela inicial. Os fixados ficam sempre no topo.', papeis: [] },
];

export function dicasPara(papel: Papel): Dica[] {
  return DICAS.filter((d) => d.papeis.length === 0 || d.papeis.includes(papel));
}

export const TEMPO_DICA_MS = 8000;
