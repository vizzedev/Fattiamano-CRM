/**
 * DMC:    FTT-50-00-50-200A
 * Título: Financeiro › Filhas da mãe "Financeiro" no menu
 * BREX:   FTT-00-00-00-022A
 */
import { ArrowDownCircle, ArrowUpCircle, Landmark } from 'lucide-react';
import type { SecaoMenu } from '@/features/00-nucleo';

export const FILHAS_FINANCEIRO: readonly SecaoMenu[] = [
  { area: 'financeiro', rota: '/financeiro', rotulo: 'Contas a receber', subtitulo: 'Parcelas dos contratos (exemplo)', icone: ArrowDownCircle },
  { area: 'financeiro', rota: '/financeiro/pagar', rotulo: 'Contas a pagar', subtitulo: 'Fábrica, frete, montagem e comissões (exemplo)', icone: ArrowUpCircle },
  { area: 'financeiro', rota: '/financeiro/caixa', rotulo: 'Caixa do mês', subtitulo: 'Previsto e realizado (exemplo)', icone: Landmark },
];
