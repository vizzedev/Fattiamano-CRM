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

async function chamar(caminho: string, metodo: 'GET' | 'POST' | 'PATCH', corpo?: unknown): Promise<unknown> {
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
  { id: 'u-dir', nome: 'Diretoria (exemplo)', papel: 'diretoria', ativo: true, email: 'diretoria@exemplo.com', telefone: '', trocar_senha: false, created_at: '2026-12-01T12:00:00Z', ultimo_acesso: '2026-12-03T12:00:00Z' },
  { id: 'u-ana', nome: 'Ana Exemplo', papel: 'vendedor', ativo: true, email: 'ana@exemplo.com', telefone: '(67) 99999-0001', trocar_senha: true, created_at: '2026-12-02T12:00:00Z', ultimo_acesso: null },
  { id: 'u-leo', nome: 'Léo Exemplo', papel: 'projetista', ativo: false, email: 'leo@exemplo.com', telefone: '', trocar_senha: false, created_at: '2026-12-02T12:00:00Z', ultimo_acesso: '2026-12-02T15:00:00Z' },
];
const SENHA_EXEMPLO = 'Exemplo2026x';

function alterarNaMemoria(id: string, mudanca: Partial<Usuario>): void {
  const i = memoria.findIndex((u) => u.id === id);
  const atual = memoria[i];
  if (atual) memoria[i] = { ...atual, ...mudanca };
}

// ---------------------------------------------------------------- chamadas
export async function listarUsuarios(): Promise<readonly Usuario[]> {
  if (emPrototipo()) return [...memoria];
  return z.array(usuarioSchema).parse(await chamar('', 'GET'));
}

export async function criarUsuario(novo: NovoUsuario): Promise<z.infer<typeof criadoSchema>> {
  if (emPrototipo()) {
    if (memoria.some((u) => u.email === novo.email.toLowerCase())) throw new Error('Já existe um login com este e-mail.');
    const id = `u-${Date.now()}`;
    const { senha, exigirTroca, ...dados } = novo;
    memoria.push({ ...dados, id, email: novo.email.toLowerCase(), ativo: true, trocar_senha: senha === undefined || exigirTroca, created_at: new Date().toISOString(), ultimo_acesso: null });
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
