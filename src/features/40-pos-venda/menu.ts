/**
 * DMC:    FTT-40-00-50-200A
 * Título: Pós-venda › Filhas da mãe "Pós-venda" no menu
 * BREX:   FTT-00-00-00-022A
 */
import { Factory, Filter, Wrench } from 'lucide-react';
import type { SecaoMenu } from '@/features/00-nucleo';
import { ETAPAS_POS, ROTULO_ETAPA_POS } from './schemas';

export const FILHAS_POS_VENDA: readonly SecaoMenu[] = [
  {
    area: 'pos_venda', rota: '/pos-venda', rotulo: 'Funil do pós-venda', subtitulo: 'Da assinatura ao pós-obra (exemplo)', icone: Filter, prefixos: ['/pos-venda/obras', '/pos-venda/etapa'],
    subpaginas: [
      { padrao: /^\/pos-venda\/obras\/[^/]+$/, titulo: 'Obra' },
      ...ETAPAS_POS.map((e) => ({ padrao: new RegExp(`^/pos-venda/etapa/${e}(/|$)`), titulo: ROTULO_ETAPA_POS[e] })),
    ],
  },
  { area: 'pos_venda', rota: '/pos-venda/montadores', rotulo: 'Montadores', subtitulo: 'Ambientes por equipe (exemplo)', icone: Wrench },
  { area: 'pos_venda', rota: '/pos-venda/fabrica', rotulo: 'Saldo na fábrica', subtitulo: 'Crédito de cada cliente (exemplo)', icone: Factory },
];
