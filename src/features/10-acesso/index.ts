/**
 * DMC:    FTT-10-00-00-000A
 * Título: Identidade e acesso › Interface pública
 * BREX:   FTT-00-00-00-022A
 */
export { TelaLogin } from './10-sessao/components/TelaLogin';
export { useSessao } from './10-sessao/useSessao';
export { sair, ErroAcesso } from './10-sessao/api';
export { podeAcessarArea, areasDoPapel, alcadaNecessaria, papelAprovaDesconto } from './10-sessao/logic';
export { ROTULO_PAPEL, AREAS, PAPEIS, type Area, type Papel, type Perfil } from './10-sessao/schemas';
