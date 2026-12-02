/**
 * DMC:    FTT-30-00-70-300A
 * Título: Comercial › Banco › Leitura do comercial no Supabase e execução das operações gravadas
 * BREX:   FTT-00-00-00-022A
 *
 * O RLS do banco decide o que cada perfil lê e grava; aqui só se pede e se converte.
 */
import { z } from 'zod';
import { supabase } from '@/lib/supabase';
import { CONFIGURACAO_EXEMPLO, planoPadrao } from '../exemplos';
import type { EstadoComercial } from '../store';
import {
  ambienteDaLinha, atividadeDaLinha, auditoriaDaLinha, clienteDaLinha, compromissoDaLinha, configuracaoDaLinha, contaDaLinha, equipeDe,
  linhaAmbiente, linhaAtividade, linhaAuditoria, linhaCliente, linhaCompromisso, linhaConfiguracao, linhaConta, linhaNegocio, linhaProfissional,
  negocioDaLinha, profissionalDaLinha,
} from './linhas';
import type { Operacao } from './plano';

export class ErroBanco extends Error {}

const LIMITE_AUDITORIA = 500;
/** Tabelas só de acréscimo: o banco não aceita alterar o que já foi registrado. */
const SO_INSERE: ReadonlySet<string> = new Set(['atividades', 'auditoria']);

/** Parâmetros como estão no banco, com chaves que o app não usa (alçadas); a gravação as preserva. */
let parametrosDoBanco: Record<string, unknown> = {};

async function ler<T extends z.ZodType>(tabela: string, schema: T, ordem?: { readonly coluna: string; readonly crescente: boolean }, limite?: number): Promise<z.infer<T>[]> {
  let consulta = supabase.from(tabela).select('*');
  if (ordem) consulta = consulta.order(ordem.coluna, { ascending: ordem.crescente });
  if (limite) consulta = consulta.limit(limite);
  const resposta = await consulta;
  if (resposta.error) throw new ErroBanco(`Não foi possível ler ${tabela}: ${resposta.error.message}`);
  const lista: unknown = resposta.data;
  return z.array(schema).parse(lista);
}

async function lerConfiguracao(): Promise<z.infer<typeof linhaConfiguracao>> {
  const resposta = await supabase.from('configuracao').select('*').eq('id', 1).maybeSingle();
  if (resposta.error) throw new ErroBanco(`Não foi possível ler a configuração: ${resposta.error.message}`);
  const linha: unknown = resposta.data;
  if (!linha) throw new ErroBanco('A configuração da loja não está no banco.');
  return linhaConfiguracao.parse(linha);
}

const doNegocio = <T extends { readonly negocio_id: string }>(lista: readonly T[], id: string): T[] => lista.filter((x) => x.negocio_id === id);

/** Lê tudo o que o usuário pode ver no comercial. */
export async function carregarComercial(): Promise<EstadoComercial> {
  const [config, contas, profs, clientes, negocios, ambientes, atividades, compromissos, auditoria] = await Promise.all([
    lerConfiguracao(), ler('contas_bancarias', linhaConta), ler('profissionais', linhaProfissional, { coluna: 'nome', crescente: true }),
    ler('clientes', linhaCliente, { coluna: 'created_at', crescente: false }), ler('negocios', linhaNegocio, { coluna: 'created_at', crescente: false }),
    ler('ambientes', linhaAmbiente, { coluna: 'ordem', crescente: true }), ler('atividades', linhaAtividade, { coluna: 'data', crescente: false }),
    ler('compromissos', linhaCompromisso, { coluna: 'created_at', crescente: true }), ler('auditoria', linhaAuditoria, { coluna: 'data', crescente: false }, LIMITE_AUDITORIA),
  ]);
  parametrosDoBanco = config.parametros;
  const profissionais = profs.map(profissionalDaLinha);
  const equipe = equipeDe(profissionais);
  const configuracao = configuracaoDaLinha(config, contas.filter((c) => c.ativo).map(contaDaLinha), CONFIGURACAO_EXEMPLO);
  const padrao = { ...planoPadrao(), contaEntradaId: configuracao.contaFabricaId };
  return {
    config: configuracao,
    profissionais,
    clientes: clientes.map(clienteDaLinha),
    negocios: negocios.map((n) => negocioDaLinha(n, {
      ambientes: doNegocio(ambientes, n.id).map(ambienteDaLinha),
      atividades: doNegocio(atividades, n.id).map(atividadeDaLinha),
      compromissos: doNegocio(compromissos, n.id).map(compromissoDaLinha),
    }, equipe, padrao)),
    auditoria: auditoria.map(auditoriaDaLinha),
  };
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
