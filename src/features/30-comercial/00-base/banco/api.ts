/**
 * DMC:    FTT-30-00-70-300A
 * Título: Comercial › Banco › Leitura do comercial no Supabase e execução das operações gravadas
 * BREX:   FTT-00-00-00-022A
 *
 * O RLS do banco decide o que cada perfil lê e grava; aqui só se pede e se converte.
 */
import { z } from 'zod';
import { agruparPor, lerPagina, lerTodas, medir, type Ordem, type Pagina } from '@/lib/dados';
import { supabase } from '@/lib/supabase';
import { STATUS_COMPROMISSO, TIPOS_COMPROMISSO, type Atividade, type Compromisso, type RegistroAuditoria } from '../schemas';
import { CONFIGURACAO_EXEMPLO, planoPadrao } from '../exemplos';
import type { EstadoComercial } from '../store';
import {
  ambienteDaLinha, atividadeDaLinha, auditoriaDaLinha, clienteDaLinha, compromissoDaLinha, configuracaoDaLinha, contaDaLinha, equipeDe,
  linhaAmbiente, linhaAtividade, linhaAuditoria, linhaCliente, linhaCompromisso, linhaConfiguracao, linhaConta, linhaNegocio, linhaProfissional,
  negocioDaLinha, profissionalDaLinha,
} from './linhas';
import type { Operacao } from './plano';

export class ErroBanco extends Error {}

/** Tabelas só de acréscimo: o banco não aceita alterar o que já foi registrado. */
const SO_INSERE: ReadonlySet<string> = new Set(['atividades', 'auditoria']);

/** Parâmetros como estão no banco, com chaves que o app não usa (alçadas); a gravação as preserva. */
let parametrosDoBanco: Record<string, unknown> = {};

async function lerConfiguracao(): Promise<z.infer<typeof linhaConfiguracao>> {
  const resposta = await supabase.from('configuracao').select('*').eq('id', 1).maybeSingle();
  if (resposta.error) throw new ErroBanco(`Não foi possível ler a configuração: ${resposta.error.message}`);
  const linha: unknown = resposta.data;
  if (!linha) throw new ErroBanco('A configuração da loja não está no banco.');
  return linhaConfiguracao.parse(linha);
}

const crescente = (coluna: string): Ordem => ({ coluna, crescente: true });
const decrescente = (coluna: string): Ordem => ({ coluna, crescente: false });

/** O que o comercial lê de cada tabela (todas as linhas, em páginas, só as colunas usadas). */
const LEITURAS = {
  configuracao: lerConfiguracao,
  contas_bancarias: () => lerTodas({ tabela: 'contas_bancarias', schema: linhaConta }),
  profissionais: () => lerTodas({ tabela: 'profissionais', schema: linhaProfissional, ordem: crescente('nome') }),
  clientes: () => lerTodas({ tabela: 'clientes', schema: linhaCliente, ordem: decrescente('created_at') }),
  negocios: () => lerTodas({ tabela: 'negocios', schema: linhaNegocio, ordem: decrescente('created_at') }),
  ambientes: () => lerTodas({ tabela: 'ambientes', schema: linhaAmbiente, ordem: crescente('ordem') }),
  compromissos: () => lerTodas({ tabela: 'compromissos', schema: linhaCompromisso, ordem: crescente('created_at') }),
} as const;

export type TabelaComercial = keyof typeof LEITURAS;
const TABELAS = Object.keys(LEITURAS).filter((t): t is TabelaComercial => t in LEITURAS);
type Linhas = { -readonly [K in TabelaComercial]: Awaited<ReturnType<(typeof LEITURAS)[K]>> };

/** Última leitura de cada tabela: depois de gravar, só as tabelas mexidas são relidas. */
let cache: Linhas | null = null;

export const ehTabelaComercial = (t: string): t is TabelaComercial => t in LEITURAS;

async function lerTabelas(tabelas: readonly TabelaComercial[]): Promise<Linhas> {
  const base = cache;
  const ou = <T,>(t: TabelaComercial, atual: T | undefined, ler: () => Promise<T>): Promise<T> =>
    (atual !== undefined && !tabelas.includes(t) ? Promise.resolve(atual) : ler());
  const [configuracao, contas, profissionais, clientes, negocios, ambientes, compromissos] = await Promise.all([
    ou('configuracao', base?.configuracao, LEITURAS.configuracao), ou('contas_bancarias', base?.contas_bancarias, LEITURAS.contas_bancarias),
    ou('profissionais', base?.profissionais, LEITURAS.profissionais), ou('clientes', base?.clientes, LEITURAS.clientes),
    ou('negocios', base?.negocios, LEITURAS.negocios), ou('ambientes', base?.ambientes, LEITURAS.ambientes),
    ou('compromissos', base?.compromissos, LEITURAS.compromissos),
  ]);
  return { configuracao, contas_bancarias: contas, profissionais, clientes, negocios, ambientes, compromissos };
}

/**
 * Lê o que o usuário pode ver no comercial. Sem lista, lê tudo; com lista, relê só essas tabelas e
 * monta o resto com a última leitura. Históricos (auditoria e atividades dos negócios) não vêm aqui:
 * são as maiores tabelas e cada tela os lê por página.
 */
export async function carregarComercial(tabelas?: ReadonlySet<TabelaComercial>): Promise<EstadoComercial> {
  return medir(tabelas ? `recarregar ${[...tabelas].join(', ')}` : 'carregar comercial', async () => {
    const lista = tabelas && cache ? TABELAS.filter((t) => tabelas.has(t)) : TABELAS;
    const linhas = await lerTabelas(lista);
    cache = linhas;
    return montar(linhas);
  });
}

function montar(l: Linhas): EstadoComercial {
  parametrosDoBanco = l.configuracao.parametros;
  const profissionais = l.profissionais.map(profissionalDaLinha);
  const equipe = equipeDe(profissionais);
  const configuracao = configuracaoDaLinha(l.configuracao, l.contas_bancarias.filter((c) => c.ativo).map(contaDaLinha), CONFIGURACAO_EXEMPLO);
  const padrao = { ...planoPadrao(), contaEntradaId: configuracao.contaFabricaId, contaSaldoId: '' };
  const ambientes = agruparPor(l.ambientes, (x) => x.negocio_id);
  const compromissos = agruparPor(l.compromissos, (x) => x.negocio_id);
  return {
    config: configuracao,
    profissionais,
    clientes: l.clientes.map(clienteDaLinha),
    negocios: l.negocios.map((n) => negocioDaLinha(n, {
      ambientes: (ambientes.get(n.id) ?? []).map(ambienteDaLinha),
      // O histórico de cada negócio é lido só quando ele é aberto (lerAtividades): é a maior tabela.
      atividades: [],
      compromissos: (compromissos.get(n.id) ?? []).map(compromissoDaLinha),
    }, equipe, padrao)),
    auditoria: [],
  };
}

/** Esquece a última leitura (ao sair). */
export function limparCache(): void {
  cache = null;
}

const TAMANHO_HISTORICO = 50;
const TAMANHO_ATIVIDADES = 30;

/** Uma página do histórico de um negócio (mais recente primeiro). */
export async function lerAtividades(negocioId: string, pagina: number): Promise<Pagina<Atividade>> {
  const r = await lerPagina({
    tabela: 'atividades', schema: linhaAtividade, ordem: decrescente('data'), pagina, tamanho: TAMANHO_ATIVIDADES,
    igual: { coluna: 'negocio_id', valor: negocioId },
  });
  return { ...r, linhas: r.linhas.map(atividadeDaLinha) };
}

/** Uma página do histórico de alterações, com busca por pessoa, ação ou detalhe. */
export async function lerHistorico(pagina: number, termo: string): Promise<Pagina<RegistroAuditoria>> {
  const r = await lerPagina({
    tabela: 'auditoria', schema: linhaAuditoria, ordem: decrescente('data'), pagina, tamanho: TAMANHO_HISTORICO,
    busca: { colunas: ['usuario_nome', 'acao', 'detalhe'], termo },
  });
  return { ...r, linhas: r.linhas.map(auditoriaDaLinha) };
}

async function executar(op: Operacao): Promise<void> {
  if (op.tipo === 'funcao') {
    const { error } = await supabase.rpc(op.nome, op.args);
    if (error) throw new ErroBanco(error.message);
    return;
  }
  if (op.tipo === 'gravar') {
    const tabela = supabase.from(op.tabela);
    const { error } = SO_INSERE.has(op.tabela) ? await tabela.insert([...op.linhas]) : await tabela.upsert([...op.linhas]);
    if (error) throw new ErroBanco(error.message);
    return;
  }
  const novos = op.campos['parametros'];
  const parametros = typeof novos === 'object' && novos !== null ? { ...parametrosDoBanco, ...novos } : parametrosDoBanco;
  const campos = op.tabela === 'configuracao' ? { ...op.campos, parametros } : op.campos;
  const { error } = await supabase.from(op.tabela).update(campos).eq('id', op.id);
  if (error) throw new ErroBanco(error.message);
}

/** Executa as operações em ordem; para na primeira que o banco recusar. */
export async function executarPlano(ops: readonly Operacao[]): Promise<void> {
  for (const op of ops) {
    await executar(op);
  }
}

/** Um compromisso da agenda da loja (migração 15): com o cliente, a vendedora e se a pessoa pode abrir o negócio. */
export interface ItemAgenda {
  readonly id: string;
  readonly negocioId: string;
  readonly tipo: Compromisso['tipo'];
  readonly status: Compromisso['status'];
  readonly inicio: string; // 'AAAA-MM-DDTHH:mm'
  readonly local: string;
  readonly responsavel: string;
  readonly cliente: string;
  readonly vendedora: string;
  readonly aberto: boolean;
}

const linhaAgenda = z.object({
  id: z.string(), negocio_id: z.string(), tipo: z.enum(TIPOS_COMPROMISSO), status: z.enum(STATUS_COMPROMISSO), inicio: z.string(),
  local: z.string(), responsavel: z.string(), cliente: z.string(), vendedora: z.string(), aberto: z.boolean(),
});

/**
 * Agenda da loja inteira entre duas datas (AAAA-MM-DD, fim exclusivo). Devolve null se a função ainda não
 * existe no banco (migração 15 não aplicada): a tela usa então os compromissos que já carregou.
 */
export async function lerAgendaDaLoja(inicio: string, fim: string): Promise<ItemAgenda[] | null> {
  const resposta: { readonly data: unknown; readonly error: unknown } = await supabase.rpc('agenda_da_loja', { p_inicio: `${inicio} 00:00:00`, p_fim: `${fim} 00:00:00` });
  if (resposta.error) return null;
  const linhas = z.array(linhaAgenda).safeParse(resposta.data);
  if (!linhas.success) return null;
  return linhas.data.map((l) => ({
    id: l.id, negocioId: l.negocio_id, tipo: l.tipo, status: l.status, inicio: l.inicio.replace(' ', 'T').slice(0, 16),
    local: l.local, responsavel: l.responsavel, cliente: l.cliente, vendedora: l.vendedora, aberto: l.aberto,
  }));
}
