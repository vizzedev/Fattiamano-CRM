/**
 * DMC:    FTT-30-00-80-310A
 * Título: Comercial › Base › Equipe convidada do negócio: leitura, convite, aceite e saída no Supabase
 * BREX:   FTT-00-00-00-022A
 *
 * Pedido de 15/12 (migração 17): a gerência comercial e a diretoria convidam vendedores e projetistas para um
 * negócio. O convidado vê o negócio e, depois de entrar, altera conforme as permissões do perfil dele.
 * No protótipo, a equipe fica só na memória.
 */
import { z } from 'zod';
import { lerConfig } from '@/lib/config';
import { supabase } from '@/lib/supabase';

export const FUNCOES = ['vendedor', 'projetista'] as const;
export type Funcao = (typeof FUNCOES)[number];
export const ROTULO_FUNCAO: Readonly<Record<Funcao, string>> = { vendedor: 'Vendedor(a)', projetista: 'Projetista' };

const linha = z.object({
  negocio_id: z.string(), perfil_id: z.string(), nome: z.string(), funcao: z.enum(FUNCOES),
  convidado_por_nome: z.string(), convidado_em: z.string(), aceito_em: z.string().nullable(),
});
export interface Participante {
  readonly negocioId: string;
  readonly perfilId: string;
  readonly nome: string;
  readonly funcao: Funcao;
  readonly convidadoPor: string;
  readonly aceito: boolean;
}

const daLinha = (l: z.infer<typeof linha>): Participante => ({
  negocioId: l.negocio_id, perfilId: l.perfil_id, nome: l.nome, funcao: l.funcao, convidadoPor: l.convidado_por_nome, aceito: l.aceito_em !== null,
});

const linhaPessoa = z.object({ id: z.string(), nome: z.string(), papel: z.enum(FUNCOES) });
export type PessoaConvidavel = z.infer<typeof linhaPessoa>;

const emPrototipo = (): boolean => lerConfig().ambiente === 'prototipo';
const COLUNAS = 'negocio_id, perfil_id, nome, funcao, convidado_por_nome, convidado_em, aceito_em';

let memoria: Participante[] = [];
const PESSOAS_EXEMPLO: readonly PessoaConvidavel[] = [
  { id: 'pe-juliana', nome: 'Juliana', papel: 'vendedor' }, { id: 'pe-fernanda', nome: 'Fernanda', papel: 'vendedor' },
  { id: 'pe-gabriel', nome: 'Gabriel', papel: 'projetista' }, { id: 'pe-ana', nome: 'Ana Flávia', papel: 'projetista' },
];

function falhou(acao: string, erro: { readonly message: string } | null): void {
  if (erro) throw new Error(`Não foi possível ${acao}: ${erro.message}`);
}

/** Equipe de um negócio. Sem a tabela no banco (migração 17 não aplicada), vem vazia. */
export async function carregarEquipe(negocioId: string): Promise<Participante[]> {
  if (emPrototipo()) return memoria.filter((p) => p.negocioId === negocioId);
  const r = await supabase.from('negocio_participantes').select(COLUNAS).eq('negocio_id', negocioId).order('convidado_em');
  if (r.error) return [];
  const lista = z.array(linha).safeParse(r.data);
  return lista.success ? lista.data.map(daLinha) : [];
}

/** Negócios em que a pessoa logada já entrou (para liberar a edição) e os convites em aberto. */
export async function carregarMinhasParticipacoes(perfilId: string): Promise<Participante[]> {
  if (emPrototipo()) return memoria.filter((p) => p.perfilId === perfilId);
  const r = await supabase.from('negocio_participantes').select(COLUNAS).eq('perfil_id', perfilId);
  if (r.error) return [];
  const lista = z.array(linha).safeParse(r.data);
  return lista.success ? lista.data.map(daLinha) : [];
}

/** Vendedores e projetistas com login ativo, para a gestão escolher. */
export async function carregarConvidaveis(): Promise<PessoaConvidavel[]> {
  if (emPrototipo()) return [...PESSOAS_EXEMPLO];
  const r = await supabase.rpc('equipe_para_convite');
  falhou('carregar a equipe', r.error);
  const lista = z.array(linhaPessoa).safeParse(r.data);
  return lista.success ? lista.data : [];
}

export interface Convite {
  readonly negocioId: string;
  readonly perfilId: string;
  readonly funcao: Funcao;
  /** Só para o protótipo, que não tem o banco para achar os nomes. */
  readonly nome: string;
  readonly autor: string;
}

export async function convidar(c: Convite): Promise<void> {
  if (emPrototipo()) {
    memoria = [...memoria.filter((p) => !(p.negocioId === c.negocioId && p.perfilId === c.perfilId)),
      { negocioId: c.negocioId, perfilId: c.perfilId, nome: c.nome, funcao: c.funcao, convidadoPor: c.autor, aceito: false }];
    return;
  }
  const { error } = await supabase.rpc('convidar_para_negocio', { p_negocio: c.negocioId, p_perfil: c.perfilId, p_funcao: c.funcao });
  falhou('enviar o convite', error);
}

export async function aceitar(negocioId: string, perfilId: string): Promise<void> {
  if (emPrototipo()) {
    memoria = memoria.map((p) => (p.negocioId === negocioId && p.perfilId === perfilId ? { ...p, aceito: true } : p));
    return;
  }
  const { error } = await supabase.rpc('aceitar_convite', { p_negocio: negocioId });
  falhou('entrar no negócio', error);
}

export async function remover(negocioId: string, perfilId: string): Promise<void> {
  if (emPrototipo()) {
    memoria = memoria.filter((p) => !(p.negocioId === negocioId && p.perfilId === perfilId));
    return;
  }
  const { error } = await supabase.rpc('remover_participante', { p_negocio: negocioId, p_perfil: perfilId });
  falhou('tirar a pessoa do negócio', error);
}
