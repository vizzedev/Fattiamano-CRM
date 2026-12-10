/**
 * DMC:    FTT-30-00-00-000A
 * Título: Comercial › Interface pública
 * BREX:   FTT-00-00-00-022A
 */
export { RotasComercial } from './RotasComercial';
export { FILHAS_COMERCIAL, FILHAS_CONFIG_COMERCIAL, SECOES_COMERCIAL } from './menu';
// Peças do quadro (sem regra do comercial), para os outros funis seguirem o mesmo desenho e comportamento.
export { AvisoDeRecusa, classeDoAlvo, ListaComEspaco, naOrdemDaPrevia, QuadroArrastavel, useCartaoArrastavel, useColunaAlvo, acabouDeArrastar } from './10-funil/components/Arraste';
export { colunaComPrevia, type Previa } from './10-funil/components/PreviaDoArraste';
export { ContadorRolante } from './10-funil/components/ContadorRolante';
export { FiltroPessoas } from './10-funil/components/FiltroPessoas';
export { LinhaDeFiltros, SeletorVisao } from './10-funil/components/FiltrosFunil';
export { PILULA } from './10-funil/components/pilula';
export { Avatar } from './00-base/components/Avatar';
export { useAteOFundo } from './10-funil/useAteOFundo';
export { useRolarQuadro } from './10-funil/useRolarQuadro';
export type { Visao } from './10-funil/logic';
export { passaNoFiltro } from './10-funil/logic';
export { abrirEtapa, entrarNaPagina, fecharEtapa, sairDaPagina, useEntrouPorTransicao, type Sentido } from './10-funil/transicao';
