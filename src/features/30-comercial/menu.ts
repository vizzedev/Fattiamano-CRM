/**
 * DMC:    FTT-30-00-50-200A
 * Título: Comercial › Seções do menu (Pipeline, Cadastros, Orçamentos, Gerencial, Parâmetros)
 * BREX:   FTT-00-00-00-022A
 *
 * Mesma organização do menu do app da equipe.
 */
import { BarChart3, FileSignature, Filter, FolderOpen, SlidersHorizontal } from 'lucide-react';
import type { Papel } from '@/features/10-acesso';
import type { SecaoMenu } from '@/features/00-nucleo';

const GESTAO: readonly Papel[] = ['diretoria', 'gerente_comercial'];

export const SECOES_COMERCIAL: readonly SecaoMenu[] = [
  { area: 'comercial', rota: '/comercial', rotulo: 'Pipeline', subtitulo: 'Planejados, soltos e nutrição', icone: Filter, prefixos: ['/comercial/negocios', '/comercial/novo-lead'] },
  {
    area: 'comercial', rota: '/comercial/clientes', rotulo: 'Cadastros', subtitulo: 'Clientes e especificadores', icone: FolderOpen,
    abas: [{ rota: '/comercial/clientes', rotulo: 'Clientes' }, { rota: '/comercial/profissionais', rotulo: 'Especificadores e equipe' }],
  },
  { area: 'comercial', rota: '/comercial/orcamentos', rotulo: 'Orçamentos e Contratos', subtitulo: 'PROMOB, negociação e contratos', icone: FileSignature },
  {
    area: 'comercial', rota: '/comercial/agenda', rotulo: 'Gerencial', subtitulo: 'Agenda, projetistas, comissões', icone: BarChart3,
    abas: [
      { rota: '/comercial/agenda', rotulo: 'Agenda' },
      { rota: '/comercial/projetistas', rotulo: 'Projetistas' },
      { rota: '/comercial/aprovacoes', rotulo: 'Aprovações', papeis: GESTAO },
      { rota: '/comercial/comissoes', rotulo: 'Comissões', papeis: GESTAO },
      { rota: '/comercial/historico', rotulo: 'Auditoria', papeis: GESTAO },
    ],
  },
  { area: 'comercial', rota: '/comercial/parametros', rotulo: 'Parâmetros', subtitulo: 'Etapas, SLAs e regras de contrato', icone: SlidersHorizontal, papeis: ['diretoria'] },
];
