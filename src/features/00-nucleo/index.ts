/**
 * DMC:    FTT-00-20-00-000A
 * Título: Núcleo › Layout › Interface pública
 * BREX:   FTT-00-00-00-022A
 */
export { Estrutura } from './10-layout/components/Estrutura';
export { abasPara, maeAtiva, maesPara, secaoAtiva, type AbaMenu, type MaeMenu, type SecaoMenu } from './10-layout/menu';
export { PaginaEmConstrucao } from './10-layout/components/PaginaEmConstrucao';
import { sobDemanda } from '@/lib/sobDemanda';

/** Início em arquivo à parte: a tela de login não baixa relógio, calendário e mural. */
export const PaginaInicio = sobDemanda(() => import('./20-inicio/components/PaginaInicio').then((m) => m.PaginaInicio));
export { aplicarPreferencias, lerPreferencias } from './30-preferencias/preferencias';
export { ControlesTela, OpcoesTelaNoMenu } from './30-preferencias/components/ControlesTela';
