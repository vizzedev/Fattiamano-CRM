/**
 * DMC:    FTT-10-30-00-510A
 * Título: Identidade e acesso › Usuários › Ligação do login ao cadastro da equipe (vendedores, projetistas e gerentes)
 * BREX:   FTT-00-00-00-022A
 *
 * Cada vendedor(a), projetista e gerente do cadastro "Especificadores e equipe" aponta para o login da pessoa
 * (profissionais.perfil_id). É por essa ligação que o vendedor vê os próprios negócios e o projetista a própria fila.
 * Ao criar o login, o servidor liga ao cadastro escolhido pela diretoria; sem escolha, procura pelo e-mail,
 * depois pelo nome (sem acento e sem diferença de maiúsculas) e só cria um cadastro novo se não achar.
 * Um login pode ocupar um cadastro de cada tipo ao mesmo tempo (ex.: gerente comercial que também vende).
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

export const TIPOS_EQUIPE = ['vendedora', 'projetista', 'gerente_comercial', 'gerente_projetos'] as const;
export type TipoEquipe = (typeof TIPOS_EQUIPE)[number];
// Gerente comercial e gerente de projetos entram na aba Gerentes de "Especificadores e equipe".

export const cadastroSchema = z.object({
  id: z.string(), tipo: z.enum(TIPOS_EQUIPE), nome: z.string(), email: z.string(), perfil_id: z.string().nullable(), ativo: z.boolean(),
});
export type Cadastro = z.infer<typeof cadastroSchema>;

/** Minúsculas, sem acento e com um espaço só entre as palavras. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Cadastro livre (sem login) do tipo pedido que bate com o e-mail ou, na falta, com o nome. */
export function acharCadastroLivre(cadastros: readonly Cadastro[], tipo: TipoEquipe, nome: string, email: string): Cadastro | undefined {
  const livres = cadastros.filter((c) => c.tipo === tipo && c.perfil_id === null);
  const mail = normalizar(email);
  const porEmail = mail === '' ? undefined : livres.find((c) => normalizar(c.email) === mail);
  return porEmail ?? livres.find((c) => normalizar(c.nome) === normalizar(nome));
}

export class ErroCadastro extends Error {}

export async function lerCadastros(adm: SupabaseClient): Promise<Cadastro[]> {
  // Filtra pelo que não é equipe: assim funciona mesmo antes de o banco ter os tipos de gerente.
  const { data, error } = await adm.from('profissionais').select('id, tipo, nome, email, perfil_id, ativo').not('tipo', 'in', '(arquiteto,indicador)').order('nome');
  if (error !== null) throw new ErroCadastro(`Não foi possível ler o cadastro da equipe: ${error.message}`);
  return z.array(cadastroSchema).parse(data);
}

/** Tira o login dos cadastros do mesmo tipo e liga ao escolhido. */
async function ligar(adm: SupabaseClient, perfilId: string, alvo: Cadastro): Promise<void> {
  const { error: erroSolta } = await adm.from('profissionais').update({ perfil_id: null }).eq('perfil_id', perfilId).eq('tipo', alvo.tipo).neq('id', alvo.id);
  if (erroSolta !== null) throw new ErroCadastro(erroSolta.message);
  const { error } = await adm.from('profissionais').update({ perfil_id: perfilId, ativo: true }).eq('id', alvo.id);
  if (error !== null) throw new ErroCadastro(error.message);
}

export interface PedidoLigacao {
  readonly perfilId: string;
  readonly nome: string;
  readonly email: string;
  readonly tipo: TipoEquipe;
  /** Cadastro escolhido pela diretoria; sem ele, a busca é automática. */
  readonly escolhido?: string | undefined;
}

export interface Ligado { readonly nome: string; readonly tipo: TipoEquipe }

/** Liga o login a um cadastro da equipe (escolhido, encontrado ou criado). Devolve o cadastro ligado, ou nulo se já estava. */
export async function ligarAoCadastro(adm: SupabaseClient, p: PedidoLigacao): Promise<Ligado | null> {
  const cadastros = await lerCadastros(adm);
  if (p.escolhido !== undefined) {
    const alvo = cadastros.find((c) => c.id === p.escolhido);
    if (alvo === undefined) throw new ErroCadastro('Cadastro da equipe não encontrado.');
    if (alvo.perfil_id !== null && alvo.perfil_id !== p.perfilId) throw new ErroCadastro(`${alvo.nome} já está ligado a outro login.`);
    await ligar(adm, p.perfilId, alvo);
    return alvo;
  }
  if (cadastros.some((c) => c.tipo === p.tipo && c.perfil_id === p.perfilId)) return null;
  const achado = acharCadastroLivre(cadastros, p.tipo, p.nome, p.email);
  if (achado !== undefined) { await ligar(adm, p.perfilId, achado); return achado; }
  const { error } = await adm.from('profissionais').insert({ tipo: p.tipo, nome: p.nome, email: p.email, perfil_id: p.perfilId });
  if (error !== null) throw new ErroCadastro(error.message);
  return { nome: p.nome, tipo: p.tipo };
}

/** Escolha da diretoria para um tipo: '' solta, 'auto' acha ou cria, ou o id de um cadastro. */
export type Escolha = '' | 'auto' | (string & {});

/** Confere que o cadastro escolhido é do tipo pedido e está livre ou já é deste login. */
export function conferirEscolha(cadastros: readonly Cadastro[], perfilId: string, tipo: TipoEquipe, id: string): Cadastro {
  const alvo = cadastros.find((c) => c.id === id);
  if (alvo === undefined) throw new ErroCadastro('Cadastro da equipe não encontrado.');
  if (alvo.tipo !== tipo) throw new ErroCadastro(`${alvo.nome} não é do tipo escolhido.`);
  if (alvo.perfil_id !== null && alvo.perfil_id !== perfilId) throw new ErroCadastro(`${alvo.nome} já está ligado a outro login.`);
  return alvo;
}

/** Aplica a escolha de um tipo: solta, liga ao escolhido ou acha/cria. Devolve o texto para a auditoria. */
export async function aplicarEscolha(adm: SupabaseClient, base: Omit<PedidoLigacao, 'tipo' | 'escolhido'>, tipo: TipoEquipe, escolha: Escolha): Promise<string> {
  if (escolha === '') {
    const { error } = await adm.from('profissionais').update({ perfil_id: null }).eq('perfil_id', base.perfilId).eq('tipo', tipo);
    if (error !== null) throw new ErroCadastro(error.message);
    return `${tipo}: sem cadastro`;
  }
  if (escolha === 'auto') {
    const feito = await ligarAoCadastro(adm, { ...base, tipo });
    return `${tipo}: ${feito?.nome ?? 'já ligado'}`;
  }
  const alvo = conferirEscolha(await lerCadastros(adm), base.perfilId, tipo, escolha);
  await ligar(adm, base.perfilId, alvo);
  return `${tipo}: ${alvo.nome}`;
}
