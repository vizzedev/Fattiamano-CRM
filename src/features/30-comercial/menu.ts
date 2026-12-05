/**
 * DMC:    FTT-30-00-50-200A
 * Título: Comercial › Filhas da área comercial (até o fechamento) e da configuração do comercial
 * BREX:   FTT-00-00-00-022A
 *
 * A mãe é a área; aqui ficam as filhas. Cada área tem o seu funil; Regras & Automações mora junto dos Parâmetros.
 */
import { BarChart3, CalendarDays, ClipboardList, FileSignature, Filter, FolderOpen, ListTodo, SlidersHorizontal } from 'lucide-react';
import type { SecaoMenu } from '@/features/00-nucleo';
import { ETAPAS_PLANEJADOS, ROTULO_ETAPA } from './00-base/schemas';


/** Filhas da mãe "Comercial · até o fechamento". */
export const FILHAS_COMERCIAL: readonly SecaoMenu[] = [
  { area: 'comercial', rota: '/comercial', rotulo: 'Funil comercial', subtitulo: 'Planejados, soltos e nutrição', icone: Filter, recurso: 'funil', prefixos: ['/comercial/negocios', '/comercial/novo-lead', '/comercial/etapa'],
    subpaginas: [
      { padrao: /\/proposta$/, titulo: 'Mesa de negociação' },
      { padrao: /\/contrato$/, titulo: 'Contrato' },
      { padrao: /\/orcamento$/, titulo: 'Orçamento' },
      { padrao: /\/briefing$/, titulo: 'Briefing' },
      { padrao: /^\/comercial\/negocios\/[^/]+$/, titulo: 'Negócio' },
      { padrao: /^\/comercial\/novo-lead$/, titulo: 'Novo lead' },
      ...ETAPAS_PLANEJADOS.map((e) => ({ padrao: new RegExp(`^/comercial/etapa/${e}(/|$)`), titulo: ROTULO_ETAPA[e] })),
    ] },
  { area: 'comercial', rota: '/comercial/rotina', rotulo: 'Rotina & Tarefas', subtitulo: 'Fila do dia e pauta da reunião', icone: ListTodo, recurso: 'rotina' },
  {
    area: 'comercial', rota: '/comercial/agenda', rotulo: 'Agenda', subtitulo: 'Visitas, briefings e projetistas', icone: CalendarDays, recurso: 'agenda',
    abas: [{ rota: '/comercial/agenda', rotulo: 'Agenda' }, { rota: '/comercial/projetistas', rotulo: 'Projetistas' }],
  },
  {
    area: 'comercial', rota: '/comercial/fila', rotulo: 'Fila de orçamentos', subtitulo: 'Pedidos ao projeto e briefing', icone: ClipboardList, recurso: 'fila',
    abas: [{ rota: '/comercial/fila', rotulo: 'Fila de orçamentos' }, { rota: '/comercial/modelo-briefing', rotulo: 'Modelo do briefing', recurso: 'modelo_briefing' }, { rota: '/comercial/cores', rotulo: 'Cores do Promob', recurso: 'cores' }],
  },
  {
    area: 'comercial', rota: '/comercial/clientes', rotulo: 'Cadastros', subtitulo: 'Clientes e especificadores', icone: FolderOpen,
    subpaginas: [{ padrao: /^\/comercial\/clientes\/[^/]+$/, titulo: 'Ficha do cliente' }],
    abas: [{ rota: '/comercial/clientes', rotulo: 'Clientes', recurso: 'clientes' }, { rota: '/comercial/profissionais', rotulo: 'Especificadores e equipe', recurso: 'especificadores' }],
  },
  {
    area: 'comercial', rota: '/comercial/orcamentos', rotulo: 'Orçamentos e Contratos', subtitulo: 'PROMOB, aprovações e contratos', icone: FileSignature, recurso: 'orcamentos',
    abas: [{ rota: '/comercial/orcamentos', rotulo: 'Orçamentos e Contratos' }, { rota: '/comercial/aprovacoes', rotulo: 'Aprovações', recurso: 'aprovacoes' }],
  },
  {
    area: 'comercial', rota: '/comercial/paineis', rotulo: 'Gestão comercial', subtitulo: 'Painéis, comissões e auditoria', icone: BarChart3, recurso: 'gestao',
    abas: [{ rota: '/comercial/paineis', rotulo: 'Painéis de Gestão' }, { rota: '/comercial/comissoes', rotulo: 'Comissões' }, { rota: '/comercial/historico', rotulo: 'Auditoria' }],
  },
];

/** Filha da mãe "Configurações": parâmetros e as regras que o sistema aplica, num lugar só. */
export const FILHAS_CONFIG_COMERCIAL: readonly SecaoMenu[] = [
  {
    area: 'comercial', rota: '/comercial/regras', rotulo: 'Parâmetros e regras', subtitulo: 'Regras & Automações, etapas, taxas e contas', icone: SlidersHorizontal, recurso: 'parametros',
    abas: [{ rota: '/comercial/regras', rotulo: 'Regras & Automações' }, { rota: '/comercial/parametros', rotulo: 'Parâmetros', recurso: 'parametros' }],
  },
];

/** Todas as seções do comercial (para as abas dentro da área). */
export const SECOES_COMERCIAL: readonly SecaoMenu[] = [...FILHAS_COMERCIAL, ...FILHAS_CONFIG_COMERCIAL];
