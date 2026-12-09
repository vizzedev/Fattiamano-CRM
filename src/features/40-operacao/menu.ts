/**
 * DMC:    FTT-40-00-50-200A
 * Título: Operação › Filhas da mãe "Operação" no menu
 * BREX:   FTT-00-00-00-022A
 */
import { Factory, Filter, Wrench } from 'lucide-react';
import type { SecaoMenu } from '@/features/00-nucleo';
import { ETAPAS_OP, ROTULO_ETAPA_OP } from './schemas';

export const FILHAS_OPERACAO: readonly SecaoMenu[] = [
  {
    area: 'operacao', rota: '/operacao', rotulo: 'Funil da operação', subtitulo: 'Da assinatura ao pós-obra (exemplo)', icone: Filter, prefixos: ['/operacao/obras', '/operacao/etapa'],
    subpaginas: [
      { padrao: /^\/operacao\/obras\/[^/]+$/, titulo: 'Obra' },
      ...ETAPAS_OP.map((e) => ({ padrao: new RegExp(`^/operacao/etapa/${e}(/|$)`), titulo: ROTULO_ETAPA_OP[e] })),
    ],
  },
  { area: 'operacao', rota: '/operacao/montadores', rotulo: 'Montadores', subtitulo: 'Ambientes por equipe (exemplo)', icone: Wrench },
  { area: 'operacao', rota: '/operacao/fabrica', rotulo: 'Saldo na fábrica', subtitulo: 'Crédito de cada cliente (exemplo)', icone: Factory },
];
