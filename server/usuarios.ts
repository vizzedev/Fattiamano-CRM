/**
 * DMC:    FTT-10-30-00-500A
 * Título: Identidade e acesso › Usuários › API do servidor para os logins da equipe (só diretoria)
 * BREX:   FTT-00-00-00-022A
 *
 * Criar login, trocar perfil, desativar e definir senha precisam da chave de serviço do Supabase,
 * que fica só aqui no servidor (variável SUPABASE_SERVICE_ROLE_KEY no Coolify) e nunca vai ao navegador.
 * Toda chamada confere o token de quem pede e exige perfil de diretoria ativo.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import express, { type Request, type Response } from 'express';
import { randomInt } from 'node:crypto';
import { z } from 'zod';
import { aplicarEscolha, ErroCadastro, lerCadastros, ligarAoCadastro, TIPOS_EQUIPE, type TipoEquipe } from './cadastro-equipe.ts';

const PAPEIS = [
  'diretoria', 'gerente_comercial', 'vendedor', 'projetista', 'supervisao_tecnica', 'financeiro', 'coordenacao_pos_venda', 'montador',
] as const;
type Papel = (typeof PAPEIS)[number];

/** Cadastros da equipe que cada perfil ocupa (ver cadastro-equipe.ts). O primeiro é o que a diretoria escolhe no formulário. */
/** A gerente de projetos também fica no cadastro de projetistas, para poder ficar com projetos. */
const TIPOS_DO_PAPEL: Partial<Record<Papel, readonly TipoEquipe[]>> = {
  vendedor: ['vendedora'], projetista: ['projetista'], supervisao_tecnica: ['projetista', 'gerente_projetos'], gerente_comercial: ['gerente_comercial'],
};
const BANIDO = '876000h'; // ~100 anos: login desativado
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz';
const DIGITOS = '23456789';
/** O Supabase recusa senha com menos de 6 caracteres. */
const SENHA_MINIMA = 6;

class ErroHttp extends Error {
  readonly status: number;
  constructor(status: number, mensagem: string) {
    super(mensagem);
    this.status = status;
  }
}

const novoSchema = z.object({
  nome: z.string().trim().min(2).max(120),
  email: z.email().max(160).transform((e) => e.toLowerCase()),
  papel: z.enum(PAPEIS),
  telefone: z.string().trim().max(30).default(''),
  /** Senha inicial digitada pela diretoria; sem ela, o sistema gera uma provisória. */
  senha: z.string().min(SENHA_MINIMA).max(72).optional(),
  exigirTroca: z.boolean().default(false),
  /** Cadastro da equipe (vendedor ou projetista) que a diretoria escolheu ligar a este login. */
  profissionalId: z.uuid().optional(),
});
/** Uma escolha por tipo da equipe: '' solta, 'auto' acha ou cria, ou o id do cadastro. */
const ligacaoSchema = z.object({
  ligacoes: z.array(z.object({ tipo: z.enum(TIPOS_EQUIPE), escolha: z.union([z.literal(''), z.literal('auto'), z.uuid()]) })).min(1).max(TIPOS_EQUIPE.length),
});
const senhaSchema = z.object({
  senha: z.string().min(SENHA_MINIMA).max(72).optional(),
  exigirTroca: z.boolean().default(false),
}).default({ exigirTroca: false });
const alteracaoSchema = z.object({
  nome: z.string().trim().min(2).max(120).optional(),
  papel: z.enum(PAPEIS).optional(),
  ativo: z.boolean().optional(),
  telefone: z.string().trim().max(30).optional(),
});
const idSchema = z.uuid();
const perfilSchema = z.object({ nome: z.string(), papel: z.enum(PAPEIS), ativo: z.boolean(), email: z.string().nullish() });
const linhaSchema = z.object({
  id: z.uuid(), nome: z.string(), papel: z.enum(PAPEIS), ativo: z.boolean(),
  email: z.string(), telefone: z.string(), trocar_senha: z.boolean(), created_at: z.string(),
});

interface Quem { readonly id: string; readonly nome: string }

function clienteAdmin(): SupabaseClient | null {
  const url = process.env['SUPABASE_URL'] ?? '';
  const chave = process.env['SUPABASE_SERVICE_ROLE_KEY'] ?? '';
  if (url === '' || chave === '') return null;
  return createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** 12 caracteres sem os que se confundem (0/O, 1/l/I), com 3 dígitos. */
export function senhaProvisoria(): string {
  const letras = Array.from({ length: 9 }, () => ALFABETO[randomInt(ALFABETO.length)] ?? 'x');
  const numeros = Array.from({ length: 3 }, () => DIGITOS[randomInt(DIGITOS.length)] ?? '7');
  return `${letras.join('')}${numeros.join('')}`;
}

async function exigirDiretoria(adm: SupabaseClient, req: Request): Promise<Quem> {
  const token = /^Bearer (.+)$/.exec(req.get('authorization') ?? '')?.[1];
  if (token === undefined) throw new ErroHttp(401, 'Faça login de novo para continuar.');
  const { data, error } = await adm.auth.getUser(token);
  if (error !== null) throw new ErroHttp(401, 'Sua sessão expirou. Faça login de novo.');
  const { data: linha } = await adm.from('perfis').select('nome, papel, ativo').eq('id', data.user.id).maybeSingle();
  const perfil = perfilSchema.safeParse(linha);
  if (!perfil.success || perfil.data.papel !== 'diretoria' || !perfil.data.ativo) {
    throw new ErroHttp(403, 'Só a diretoria cria e altera os logins da equipe.');
  }
  return { id: data.user.id, nome: perfil.data.nome };
}

async function auditar(adm: SupabaseClient, quem: Quem, acao: string, detalhe: string): Promise<void> {
  await adm.from('auditoria').insert({ usuario_id: quem.id, usuario_nome: quem.nome, acao, detalhe: detalhe.slice(0, 1000) });
}

interface Pessoa { readonly nome: string; readonly email: string; readonly papel: Papel }

/** Liga o login aos cadastros da equipe do perfil (o escolhido e, nos outros tipos, o achado ou um novo). Devolve um aviso se não der. */
async function vincularProfissional(adm: SupabaseClient, perfilId: string, pessoa: Pessoa, escolhido?: string): Promise<string> {
  const base = { perfilId, nome: pessoa.nome, email: pessoa.email };
  try {
    const feito = escolhido === undefined ? null : await ligarAoCadastro(adm, { ...base, tipo: 'vendedora', escolhido });
    for (const tipo of TIPOS_DO_PAPEL[pessoa.papel] ?? []) {
      if (tipo !== feito?.tipo) await ligarAoCadastro(adm, { ...base, tipo });
    }
    return '';
  } catch (erro) {
    return `O login foi salvo, mas não deu para ligar ao cadastro da equipe: ${erro instanceof Error ? erro.message : String(erro)}`;
  }
}

async function listar(adm: SupabaseClient): Promise<unknown> {
  const { data, error } = await adm.from('perfis')
    .select('id, nome, papel, ativo, email, telefone, trocar_senha, created_at').order('nome');
  if (error !== null) throw new ErroHttp(500, `Não foi possível ler os usuários: ${error.message}`);
  const { data: auth } = await adm.auth.admin.listUsers({ perPage: 1000 });
  const acessos = new Map((auth.users ?? []).map((u) => [u.id, { ultimo: u.last_sign_in_at ?? null, email: u.email ?? '' }]));
  const cadastros = await lerCadastros(adm);
  return z.array(linhaSchema).parse(data).map((p) => ({
    ...p, email: p.email || (acessos.get(p.id)?.email ?? ''), ultimo_acesso: acessos.get(p.id)?.ultimo ?? null,
    cadastros: cadastros.filter((c) => c.perfil_id === p.id).map(({ id, tipo, nome }) => ({ id, tipo, nome })),
  }));
}

/** Senha digitada pela diretoria (troca só se ela pedir) ou provisória gerada (troca sempre). */
function escolherSenha(pedido: { readonly senha?: string | undefined; readonly exigirTroca: boolean }): { senha: string; trocar: boolean; gerada: boolean } {
  return pedido.senha === undefined
    ? { senha: senhaProvisoria(), trocar: true, gerada: true }
    : { senha: pedido.senha, trocar: pedido.exigirTroca, gerada: false };
}

async function criar(adm: SupabaseClient, quem: Quem, corpo: unknown): Promise<unknown> {
  const { senha: digitada, exigirTroca, profissionalId, ...novo } = novoSchema.parse(corpo);
  const { senha, trocar, gerada } = escolherSenha({ senha: digitada, exigirTroca });
  const { data, error } = await adm.auth.admin.createUser({ email: novo.email, password: senha, email_confirm: true, user_metadata: { nome: novo.nome } });
  if (error !== null) {
    const repetido = /already|registered|exists/i.test(error.message);
    throw new ErroHttp(repetido ? 409 : 500, repetido ? 'Já existe um login com este e-mail.' : `Não foi possível criar o login: ${error.message}`);
  }
  const id = data.user.id;
  const { error: erroPerfil } = await adm.from('perfis')
    .upsert({ id, nome: novo.nome, papel: novo.papel, email: novo.email, telefone: novo.telefone, trocar_senha: trocar, ativo: true });
  if (erroPerfil !== null) {
    await adm.auth.admin.deleteUser(id);
    throw new ErroHttp(500, `Não foi possível gravar o perfil: ${erroPerfil.message}`);
  }
  const aviso = await vincularProfissional(adm, id, novo, profissionalId);
  await auditar(adm, quem, 'Login criado', `${novo.nome} (${novo.papel}), ${gerada ? 'senha provisória gerada' : 'senha definida pela diretoria'}`);
  return { id, senha: gerada ? senha : '', aviso };
}

function conferirProprio(quem: Quem, id: string, mudanca: z.infer<typeof alteracaoSchema>): void {
  if (id !== quem.id) return;
  if (mudanca.ativo === false || (mudanca.papel !== undefined && mudanca.papel !== 'diretoria')) {
    throw new ErroHttp(400, 'Você não pode tirar o seu próprio acesso de diretoria. Peça a outra pessoa da diretoria.');
  }
}

async function alterar(adm: SupabaseClient, quem: Quem, id: string, corpo: unknown): Promise<unknown> {
  const mudanca = alteracaoSchema.parse(corpo);
  conferirProprio(quem, id, mudanca);
  const { data, error } = await adm.from('perfis').update(mudanca).eq('id', id).select('nome, papel, ativo, email').maybeSingle();
  if (error !== null) throw new ErroHttp(500, `Não foi possível salvar: ${error.message}`);
  const perfil = perfilSchema.safeParse(data);
  if (!perfil.success) throw new ErroHttp(404, 'Usuário não encontrado.');
  if (mudanca.ativo !== undefined) {
    const { error: erroBan } = await adm.auth.admin.updateUserById(id, { ban_duration: mudanca.ativo ? 'none' : BANIDO });
    if (erroBan !== null) throw new ErroHttp(500, `Perfil salvo, mas o login não mudou: ${erroBan.message}`);
  }
  const aviso = mudanca.papel === undefined ? '' : await vincularProfissional(adm, id, { ...perfil.data, email: perfil.data.email ?? '' });
  await auditar(adm, quem, 'Login alterado', `${perfil.data.nome}: ${JSON.stringify(mudanca)}`);
  return { aviso };
}

async function novaSenha(adm: SupabaseClient, quem: Quem, id: string, corpo: unknown): Promise<unknown> {
  const { senha, trocar, gerada } = escolherSenha(senhaSchema.parse(corpo ?? undefined));
  const { error } = await adm.auth.admin.updateUserById(id, { password: senha });
  if (error !== null) throw new ErroHttp(500, `Não foi possível trocar a senha: ${error.message}`);
  const { data } = await adm.from('perfis').update({ trocar_senha: trocar }).eq('id', id).select('nome').maybeSingle();
  const nome = z.object({ nome: z.string() }).catch({ nome: id }).parse(data).nome;
  await auditar(adm, quem, gerada ? 'Senha provisória gerada' : 'Senha definida pela diretoria', nome);
  return { senha: gerada ? senha : '' };
}

/** Diretoria liga o login aos cadastros da equipe, um por tipo (pode ser gerente e vendedor ao mesmo tempo). */
async function ligarCadastro(adm: SupabaseClient, quem: Quem, id: string, corpo: unknown): Promise<unknown> {
  const { ligacoes } = ligacaoSchema.parse(corpo);
  const { data } = await adm.from('perfis').select('nome, papel, ativo, email').eq('id', id).maybeSingle();
  const perfil = perfilSchema.safeParse(data);
  if (!perfil.success) throw new ErroHttp(404, 'Usuário não encontrado.');
  const base = { perfilId: id, nome: perfil.data.nome, email: perfil.data.email ?? '' };
  const feitos: string[] = [];
  for (const { tipo, escolha } of ligacoes) feitos.push(await aplicarEscolha(adm, base, tipo, escolha));
  await auditar(adm, quem, 'Login e cadastro da equipe', `${perfil.data.nome}: ${feitos.join('; ')}`);
  return { ok: true };
}

type Acao = (adm: SupabaseClient, quem: Quem, req: Request) => Promise<unknown>;

function responderErro(res: Response, erro: unknown): void {
  if (erro instanceof ErroHttp) { res.status(erro.status).json({ erro: erro.message }); return; }
  if (erro instanceof ErroCadastro) { res.status(400).json({ erro: erro.message }); return; }
  if (erro instanceof z.ZodError) { res.status(400).json({ erro: 'Dados inválidos. Confira os campos.' }); return; }
  console.error(JSON.stringify({ nivel: 'erro', dmc: 'FTT-10-30-00-500A', msg: String(erro) }));
  res.status(500).json({ erro: 'Erro inesperado no servidor.' });
}

function rota(acao: Acao) {
  return (req: Request, res: Response): void => {
    const adm = clienteAdmin();
    if (adm === null) {
      res.status(503).json({ erro: 'Falta configurar SUPABASE_SERVICE_ROLE_KEY no servidor (Coolify).' });
      return;
    }
    void exigirDiretoria(adm, req)
      .then((quem) => acao(adm, quem, req))
      .then((corpo) => { res.set('Cache-Control', 'no-store').json(corpo); })
      .catch((erro: unknown) => { responderErro(res, erro); });
  };
}

const idDe = (req: Request): string => idSchema.parse(req.params['id']);

export function rotasUsuarios(): express.Router {
  const r = express.Router();
  r.use(express.json({ limit: '20kb' }));
  r.get('/', rota((adm) => listar(adm)));
  r.get('/equipe', rota((adm) => lerCadastros(adm)));
  r.post('/', rota((adm, quem, req) => criar(adm, quem, req.body)));
  r.patch('/:id', rota((adm, quem, req) => alterar(adm, quem, idDe(req), req.body)));
  r.put('/:id/cadastro', rota((adm, quem, req) => ligarCadastro(adm, quem, idDe(req), req.body)));
  r.post('/:id/senha', rota((adm, quem, req) => novaSenha(adm, quem, idDe(req), req.body)));
  return r;
}
