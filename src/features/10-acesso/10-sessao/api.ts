/**
 * DMC:    FTT-10-10-00-300A
 * Título: Identidade e acesso › Sessão › Acesso a dados (login e perfil)
 * BREX:   FTT-00-00-00-022A
 */
import { supabase } from '@/lib/supabase';
import { carregarAcessos } from '../20-permissoes/api';
import { perfilSchema, type DadosLogin, type Perfil } from './schemas';

export class ErroAcesso extends Error {}

export async function entrar(dados: DadosLogin): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email: dados.email, password: dados.senha });
  if (error) {
    throw new ErroAcesso(
      error.status === 400 ? 'E-mail ou senha incorretos. Confira e tente de novo.' : `Não foi possível entrar: ${error.message}`,
    );
  }
}

export async function sair(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw new ErroAcesso(`Não foi possível sair: ${error.message}`);
}

/** Perfil do usuário logado, ou null se não houver sessão. */
export async function buscarPerfilAtual(): Promise<Perfil | null> {
  const { data: sessao, error: erroSessao } = await supabase.auth.getSession();
  if (erroSessao) throw new ErroAcesso(erroSessao.message);
  const usuario = sessao.session?.user;
  if (!usuario) return null;

  const resposta = await supabase.from('perfis').select('*').eq('id', usuario.id).maybeSingle();
  const data: unknown = resposta.data;
  const error = resposta.error;
  if (error) throw new ErroAcesso(`Não foi possível ler o seu perfil: ${error.message}`);
  if (!data) throw new ErroAcesso('Seu usuário ainda não tem perfil. Peça à diretoria para liberar o acesso.');

  const perfil = perfilSchema.parse(data);
  if (!perfil.ativo) throw new ErroAcesso('Seu acesso está desativado. Fale com a diretoria.');
  const acessos = await carregarAcessos(perfil.papel);
  return { id: perfil.id, nome: perfil.nome, papel: perfil.papel, ativo: perfil.ativo, trocarSenha: perfil.trocar_senha ?? false, acessos };
}

/** Troca a senha provisória pela definitiva e tira a marca do perfil. */
export async function trocarSenha(senha: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error) throw new ErroAcesso(`Não foi possível trocar a senha: ${error.message}`);
  const { error: erroMarca } = await supabase.rpc('senha_trocada');
  if (erroMarca) throw new ErroAcesso(`A senha mudou, mas não deu para registrar: ${erroMarca.message}`);
}
