/**
 * DMC:    FTT-10-10-00-300A
 * Título: Identidade e acesso › Sessão › Acesso a dados (login e perfil)
 * BREX:   FTT-00-00-00-022A
 */
import { supabase } from '@/lib/supabase';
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

  const { data, error } = await supabase
    .from('perfis')
    .select('id, nome, papel, ativo')
    .eq('id', usuario.id)
    .maybeSingle();
  if (error) throw new ErroAcesso(`Não foi possível ler o seu perfil: ${error.message}`);
  if (!data) throw new ErroAcesso('Seu usuário ainda não tem perfil. Peça à diretoria para liberar o acesso.');

  const perfil = perfilSchema.parse(data);
  if (!perfil.ativo) throw new ErroAcesso('Seu acesso está desativado. Fale com a diretoria.');
  return perfil;
}
