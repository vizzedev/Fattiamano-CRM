/**
 * DMC:    FTT-30-00-50-200A
 * Título: Comercial › Filhas da área comercial (até o fechamento) e da configuração do comercial
 * BREX:   FTT-00-00-00-022A
 *
 * A mãe é a área; aqui ficam as filhas. Cada área tem o seu funil; Regras & Automações mora junto dos Parâmetros.
 */
import { BarChart3, CalendarDays, FileSignature, Filter, FolderOpen, ListTodo, SlidersHorizontal } from 'lucide-react';
import type { Papel } from '@/features/10-acesso';
import type { SecaoMenu } from '@/features/00-nucleo';

const GESTAO: readonly Papel[] = ['diretoria', 'gerente_comercial'];

/** Filhas da mãe "Comercial · até o fechamento". */
export const FILHAS_COMERCIAL: readonly SecaoMenu[] = [
  { area: 'comercial', rota: '/comercial', rotulo: 'Funil comercial', subtitulo: 'Planejados, soltos e nutrição', icone: Filter, prefixos: ['/comercial/negocios', '/comercial/novo-lead'],
    subpaginas: [
      { padrao: /\/proposta$/, titulo: 'Mesa de negociação' },
      { padrao: /\/contrato$/, titulo: 'Contrato' },
      { padrao: /\/orcamento$/, titulo: 'Orçamento' },
      { padrao: /^\/comercial\/negocios\/[^/]+$/, titulo: 'Negócio' },
      { padrao: /^\/comercial\/novo-lead$/, titulo: 'Novo lead' },
    ] },
  { area: 'comercial', rota: '/comercial/rotina', rotulo: 'Rotina & Tarefas', subtitulo: 'Fila do dia e pauta da reunião', icone: ListTodo },
  {
    area: 'comercial', rota: '/comercial/agenda', rotulo: 'Agenda', subtitulo: 'Visitas, briefings e projetistas', icone: CalendarDays,
    abas: [{ rota: '/comercial/agenda', rotulo: 'Agenda' }, { rota: '/comercial/projetistas', rotulo: 'Projetistas' }],
  },
  {
    area: 'comercial', rota: '/comercial/clientes', rotulo: 'Cadastros', subtitulo: 'Clientes e especificadores', icone: FolderOpen,
    subpaginas: [{ padrao: /^\/comercial\/clientes\/[^/]+$/, titulo: 'Ficha do cliente' }],
    abas: [{ rota: '/comercial/clientes', rotulo: 'Clientes' }, { rota: '/comercial/profissionais', rotulo: 'Especificadores e equipe' }],
  },
  {
    area: 'comercial', rota: '/comercial/orcamentos', rotulo: 'Orçamentos e Contratos', subtitulo: 'PROMOB, aprovações e contratos', icone: FileSignature,
    abas: [{ rota: '/comercial/orcamentos', rotulo: 'Orçamentos e Contratos' }, { rota: '/comercial/aprovacoes', rotulo: 'Aprovações', papeis: GESTAO }],
  },
  {
    area: 'comercial', rota: '/comercial/paineis', rotulo: 'Gestão comercial', subtitulo: 'Painéis, comissões e auditoria', icone: BarChart3, papeis: GESTAO,
    abas: [{ rota: '/comercial/paineis', rotulo: 'Painéis de Gestão' }, { rota: '/comercial/comissoes', rotulo: 'Comissões' }, { rota: '/comercial/historico', rotulo: 'Auditoria' }],
  },
];

/** Filha da mãe "Configurações": parâmetros e as regras que o sistema aplica, num lugar só. */
export const FILHAS_CONFIG_COMERCIAL: readonly SecaoMenu[] = [
  {
    area: 'comercial', rota: '/comercial/regras', rotulo: 'Parâmetros e regras', subtitulo: 'Regras & Automações, etapas, taxas e contas', icone: SlidersHorizontal, papeis: GESTAO,
    abas: [{ rota: '/comercial/regras', rotulo: 'Regras & Automações' }, { rota: '/comercial/parametros', rotulo: 'Parâmetros', papeis: ['diretoria'] }],
  },
];

/** Todas as seções do comercial (para as abas dentro da área). */
export const SECOES_COMERCIAL: readonly SecaoMenu[] = [...FILHAS_COMERCIAL, ...FILHAS_CONFIG_COMERCIAL];
