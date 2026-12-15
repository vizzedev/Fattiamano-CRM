/**
 * DMC:    FTT-10-30-00-300A
 * Título: Identidade e acesso › Usuários › Chamadas à API de logins (servidor do app) e modo protótipo
 * BREX:   FTT-00-00-00-022A
 *
 * Os logins passam pelo servidor do app (server/usuarios.ts), que guarda a chave de serviço.
 * O navegador manda só o token da sessão; o servidor confere se é diretoria.
 */
import { z } from 'zod';
import { lerConfig } from '@/lib/config';
import { supabase } from '@/lib/supabase';
import { papelSchema, type Papel } from '../10-sessao/schemas';

/** Tipos do cadastro da equipe que se ligam a um login. */
export const TIPOS_EQUIPE = ['vendedora', 'projetista', 'gerente_comercial', 'gerente_projetos'] as const;
export type TipoEquipe = (typeof TIPOS_EQUIPE)[number];
export const ROTULO_EQUIPE: Readonly<Record<TipoEquipe, string>> = {
  vendedora: 'Vendedor(a)', projetista: 'Projetista', gerente_comercial: 'Gerente comercial', gerente_projetos: 'Gerente de projetos',
};
/**
 * Cadastro da equipe que a diretoria escolhe ao criar o login de cada perfil. O servidor liga também os outros:
 * a gerente de projetos fica com o cadastro de projetista (escolhido) e o de gerente (automático).
 */
export const TIPO_DO_PAPEL: Partial<Record<Papel, TipoEquipe>> = {
  vendedor: 'vendedora', projetista: 'projetista', supervisao_tecnica: 'projetista', gerente_comercial: 'gerente_comercial',
};

/** Vendedor(a) ou projetista do cadastro "Especificadores e equipe", com o login ligado (se houver). */
export const cadastroEquipeSchema = z.object({
  id: z.string(), tipo: z.enum(TIPOS_EQUIPE), nome: z.string(), email: z.string(), perfil_id: z.string().nullable(), ativo: z.boolean(),
});
export type CadastroEquipe = Readonly<z.infer<typeof cadastroEquipeSchema>>;
const ligadoSchema = z.object({ id: z.string(), tipo: z.enum(TIPOS_EQUIPE), nome: z.string() });

export const usuarioSchema = z.object({
  id: z.string(),
  nome: z.string(),
  papel: papelSchema,
  ativo: z.boolean(),
  email: z.string(),
  telefone: z.string(),
  trocar_senha: z.boolean(),
  created_at: z.string(),
  ultimo_acesso: z.string().nullable(),
  /** Cadastros da equipe ligados a este login. */
  cadastros: z.array(ligadoSchema).default([]),
});
export type Usuario = Readonly<z.infer<typeof usuarioSchema>>;

/** O Supabase recusa senha com menos de 6 caracteres. */
export const SENHA_MINIMA = 6;
const senhaDigitada = z.string().min(SENHA_MINIMA, `Use pelo menos ${SENHA_MINIMA} caracteres.`).max(72, 'Use no máximo 72 caracteres.');

export const novoUsuarioSchema = z.object({
  nome: z.string().trim().min(2, 'Digite o nome (pelo menos 2 letras).').max(120),
  email: z.email('Digite um e-mail válido.').max(160),
  telefone: z.string().trim().max(30).default(''),
  papel: papelSchema,
  /** Vazio: o sistema gera uma senha provisória. */
  senha: senhaDigitada.optional(),
  exigirTroca: z.boolean().default(false),
  /** Cadastro da equipe escolhido; vazio: o servidor procura pelo e-mail ou nome, ou cria um. */
  profissionalId: z.string().optional(),
});

/** Senha que a diretoria define para alguém: digitada ou, sem ela, provisória gerada pelo sistema. */
export const pedidoSenhaSchema = z.object({ senha: senhaDigitada.optional(), exigirTroca: z.boolean().default(false) });
export type PedidoSenha = z.infer<typeof pedidoSenhaSchema>;
export type NovoUsuario = z.infer<typeof novoUsuarioSchema>;

export interface Alteracao {
  readonly nome?: string;
  readonly papel?: Papel;
  readonly ativo?: boolean;
}

const criadoSchema = z.object({ id: z.string(), senha: z.string(), aviso: z.string() });
const avisoSchema = z.object({ aviso: z.string() });
const senhaSchema = z.object({ senha: z.string() });
const erroSchema = z.object({ erro: z.string() });

const emPrototipo = (): boolean => lerConfig().ambiente === 'prototipo';

async function chamar(caminho: string, metodo: 'GET' | 'POST' | 'PATCH' | 'PUT', corpo?: unknown): Promise<unknown> {
  const { data } = await supabase.auth.getSession();
  const resposta = await fetch(`/api/usuarios${caminho}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token ?? ''}` },
    ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
  });
  const json: unknown = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw new Error(erroSchema.catch({ erro: `Erro ${resposta.status} no servidor.` }).parse(json).erro);
  return json;
}

// ---------------------------------------------------------------- protótipo (em memória)
const memoria: Usuario[] = [
  { id: 'u-dir', nome: 'Diretoria (exemplo)', papel: 'diretoria', ativo: true, email: 'diretoria@exemplo.com', telefone: '', trocar_senha: false, created_at: '2026-12-01T12:00:00Z', ultimo_acesso: '2026-12-03T12:00:00Z', cadastros: [] },
  { id: 'u-ana', nome: 'Ana Exemplo', papel: 'vendedor', ativo: true, email: 'ana@exemplo.com', telefone: '(67) 99999-0001', trocar_senha: true, created_at: '2026-12-02T12:00:00Z', ultimo_acesso: null, cadastros: [] },
  { id: 'u-leo', nome: 'Léo Exemplo', papel: 'projetista', ativo: false, email: 'leo@exemplo.com', telefone: '', trocar_senha: false, created_at: '2026-12-02T12:00:00Z', ultimo_acesso: '2026-12-02T15:00:00Z', cadastros: [] },
];
const SENHA_EXEMPLO = 'Exemplo2026x';
const equipeNaMemoria: CadastroEquipe[] = [
  { id: 'p-ana', tipo: 'vendedora', nome: 'Ana Exemplo', email: 'ana@exemplo.com', perfil_id: 'u-ana', ativo: true },
  { id: 'p-bia', tipo: 'vendedora', nome: 'Bia Exemplo', email: 'bia@exemplo.com', perfil_id: null, ativo: true },
  { id: 'p-leo', tipo: 'projetista', nome: 'Léo Exemplo', email: 'leo@exemplo.com', perfil_id: null, ativo: true },
];

function ligarNaMemoria(perfilId: string, tipo: TipoEquipe, escolha: Escolha): void {
  equipeNaMemoria.forEach((c, i) => {
    if (c.perfil_id === perfilId && c.tipo === tipo && c.id !== escolha) equipeNaMemoria[i] = { ...c, perfil_id: null };
  });
  const i = escolha === 'auto'
    ? equipeNaMemoria.findIndex((c) => c.tipo === tipo && (c.perfil_id === perfilId || c.perfil_id === null))
    : equipeNaMemoria.findIndex((c) => c.id === escolha && c.tipo === tipo);
  const atual = equipeNaMemoria[i];
  if (atual) { equipeNaMemoria[i] = { ...atual, perfil_id: perfilId }; return; }
  const dono = memoria.find((u) => u.id === perfilId);
  if (escolha === 'auto' && dono) equipeNaMemoria.push({ id: `p-${Date.now()}`, tipo, nome: dono.nome, email: dono.email, perfil_id: perfilId, ativo: true });
}

function comCadastros(u: Usuario): Usuario {
  return { ...u, cadastros: equipeNaMemoria.filter((c) => c.perfil_id === u.id).map(({ id, tipo, nome }) => ({ id, tipo, nome })) };
}

function alterarNaMemoria(id: string, mudanca: Partial<Usuario>): void {
  const i = memoria.findIndex((u) => u.id === id);
  const atual = memoria[i];
  if (atual) memoria[i] = { ...atual, ...mudanca };
}

// ---------------------------------------------------------------- chamadas
export async function listarUsuarios(): Promise<readonly Usuario[]> {
  if (emPrototipo()) return memoria.map(comCadastros);
  return z.array(usuarioSchema).parse(await chamar('', 'GET'));
}

export async function criarUsuario(novo: NovoUsuario): Promise<z.infer<typeof criadoSchema>> {
  if (emPrototipo()) {
    if (memoria.some((u) => u.email === novo.email.toLowerCase())) throw new Error('Já existe um login com este e-mail.');
    const id = `u-${Date.now()}`;
    const { senha, exigirTroca, profissionalId, ...dados } = novo;
    memoria.push({ ...dados, id, email: novo.email.toLowerCase(), ativo: true, trocar_senha: senha === undefined || exigirTroca, created_at: new Date().toISOString(), ultimo_acesso: null, cadastros: [] });
    const escolhido = equipeNaMemoria.find((c) => c.id === profissionalId);
    if (escolhido) ligarNaMemoria(id, escolhido.tipo, escolhido.id);
    return { id, senha: senha === undefined ? SENHA_EXEMPLO : '', aviso: '' };
  }
  return criadoSchema.parse(await chamar('', 'POST', novo));
}

export async function alterarUsuario(id: string, mudanca: Alteracao): Promise<string> {
  if (emPrototipo()) {
    alterarNaMemoria(id, mudanca);
    return '';
  }
  return avisoSchema.parse(await chamar(`/${id}`, 'PATCH', mudanca)).aviso;
}

/** Devolve a senha provisória gerada, ou vazio quando a diretoria digitou a senha. */
export async function definirSenha(id: string, pedido: PedidoSenha): Promise<string> {
  if (emPrototipo()) {
    alterarNaMemoria(id, { trocar_senha: pedido.senha === undefined || pedido.exigirTroca });
    return pedido.senha === undefined ? SENHA_EXEMPLO : '';
  }
  return senhaSchema.parse(await chamar(`/${id}/senha`, 'POST', pedido)).senha;
}

/** Vendedores e projetistas do cadastro da equipe, com o login de cada um. */
export async function listarEquipe(): Promise<readonly CadastroEquipe[]> {
  if (emPrototipo()) return [...equipeNaMemoria];
  return z.array(cadastroEquipeSchema).parse(await chamar('/equipe', 'GET'));
}

/** Escolha para um tipo da equipe: '' solta, 'auto' acha pelo e-mail ou nome (ou cria), ou o id do cadastro. */
export type Escolha = '' | 'auto' | (string & {});
export interface Ligacao { readonly tipo: TipoEquipe; readonly escolha: Escolha }

/** Liga o login aos cadastros da equipe, um por tipo: a mesma pessoa pode ser gerente e vendedora. */
export async function ligarCadastros(id: string, ligacoes: readonly Ligacao[]): Promise<void> {
  if (emPrototipo()) { ligacoes.forEach((l) => ligarNaMemoria(id, l.tipo, l.escolha)); return; }
  await chamar(`/${id}/cadastro`, 'PUT', { ligacoes });
}
