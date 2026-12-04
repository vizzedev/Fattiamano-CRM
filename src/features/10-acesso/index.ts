/**
 * DMC:    FTT-10-00-00-000A
 * Título: Identidade e acesso › Interface pública
 * BREX:   FTT-00-00-00-022A
 */
export { TelaLogin } from './10-sessao/components/TelaLogin';
export { TelaTrocarSenha } from './10-sessao/components/TelaTrocarSenha';
import { sobDemanda } from '@/lib/sobDemanda';

/** Usuários e acessos em arquivo à parte: só a diretoria abre. */
/** Minha conta: troca da própria senha. */
export const TelaMinhaConta = sobDemanda(() => import('./10-sessao/components/TelaMinhaConta').then((m) => m.TelaMinhaConta));
export const TelaUsuarios = sobDemanda(() => import('./30-usuarios/components/TelaUsuarios').then((m) => m.TelaUsuarios));
export { pode, criaLead, nivelDe, RECURSOS, type QuemAcessa, type Recurso } from './20-permissoes/matriz';
export { useSessao } from './10-sessao/useSessao';
export { sair, ErroAcesso } from './10-sessao/api';
export { podeAcessarArea, areasDoPapel, alcadaNecessaria, papelAprovaDesconto } from './10-sessao/logic';
export { ROTULO_PAPEL, AREAS, PAPEIS, type Acessos, type Area, type Nivel, type Papel, type Perfil } from './10-sessao/schemas';
