/**
 * DMC:    FTT-30-00-70-200A
 * Título: Comercial › Banco › Linhas das tabelas do Supabase e conversão para o domínio
 * BREX:   FTT-00-00-00-022A
 *
 * Funções puras: validam com zod o que vem do banco e convertem nos tipos do domínio, e o caminho de volta.
 * Nos negócios, o banco guarda ids de profissionais; o domínio guarda nomes. A conversão usa a lista de profissionais.
 */
import { z } from 'zod';
import { PARAMETROS_PADRAO, type Parametros } from '../../30-negociacao/logic';
import type { PlanoPagamento } from '../../30-negociacao/pagamento';
import { briefingDaLinha, modeloDaLinha, pedidoDaLinha } from '../../80-fila/fila';
import { coresDaLinha, versoesDaLinha } from '../../90-promob/versoes';
import { RESPONSAVEIS_PADRAO } from '../exemplos';
import {
  ETAPAS_PLANEJADOS, MOTIVOS_BLOQUEIO, PAPEIS_DE_ETAPA, STATUS_COMPROMISSO, STATUS_MANUAL, TIPOS_COMPROMISSO,
  type Ambiente, type Atividade, type Cliente, type Compromisso, type EnderecoPartes, type Configuracao, type ContaBancaria, type Negocio,
  TIPOS_PROFISSIONAL, type Profissional, type RegistroAuditoria, type TipoCaptacao, type TipoProfissional,
} from '../schemas';

const numero = z.union([z.number(), z.string()]).transform((v) => Number(v));
const texto = z.string().nullable().transform((v) => v ?? '');

export const linhaCliente = z.object({
  id: z.string(), tipo_pessoa: z.enum(['pf', 'pj']), nome: z.string(), telefone: z.string(), email: z.string(), documento: z.string(),
  endereco: z.string(), endereco_obra: z.string(), origem: z.enum(['instagram', 'whatsapp', 'indicacao', 'arquiteto', 'loja', 'site']),
  /** Endereço em partes (migração 20261206000011); falta enquanto ela não for aplicada. */
  endereco_partes: z.unknown().optional(), endereco_obra_partes: z.unknown().optional(),
});
export const linhaProfissional = z.object({
  id: z.string(), tipo: z.enum(TIPOS_PROFISSIONAL), nome: z.string(), escritorio: z.string(), telefone: z.string(),
  email: z.string(), documento: z.string(), chave_pix: z.string(), percentual_padrao: numero.nullable(), ativo: z.boolean(),
  perfil_id: z.string().nullable().default(null),
});
export const linhaConta = z.object({ id: z.string(), apelido: z.string(), banco: z.string(), agencia: z.string(), conta: z.string(), titular: z.string(), documento: z.string(), ativo: z.boolean() });
export const linhaAmbiente = z.object({
  id: z.string(), negocio_id: z.string(), ordem: z.number(), nome: z.string(), custo_fabrica: numero, cor: z.string(), puxador: z.string(),
  ferragem: z.string(), observacao: z.string(), ativo: z.boolean(),
});
export const linhaAtividade = z.object({ id: z.string(), negocio_id: z.string(), data: z.string(), tipo: z.enum(['contato', 'visita', 'reuniao', 'projeto', 'sistema']), texto: z.string(), autor_nome: z.string() });
export const linhaCompromisso = z.object({
  id: z.string(), negocio_id: z.string(), tipo: z.enum(TIPOS_COMPROMISSO), status: z.enum(STATUS_COMPROMISSO), inicio: z.string().nullable(),
  duracao_min: z.number(), local: z.string(), responsavel: z.string(), observacao: z.string(),
});
export const linhaAuditoria = z.object({ id: numero, data: z.string(), usuario_nome: z.string(), acao: z.string(), detalhe: z.string() });
export const linhaNegocio = z.object({
  id: z.string(), cliente_id: z.string(), titulo: z.string(), tipo: z.enum(['planejados', 'soltos']), etapa: z.enum(ETAPAS_PLANEJADOS),
  etapa_desde: z.string(), status: z.enum(STATUS_MANUAL).nullable(), prazo_projeto: z.string().nullable(), assinado_em: z.string().nullable(),
  situacao: z.enum(['aberto', 'ganho', 'perdido']), vendedora_id: z.string(), projetista_id: z.string().nullable(),
  captacao_tipo: z.enum(['vendedora', 'arquiteto', 'indicador']), captacao_id: z.string(), arquiteto_id: z.string().nullable(), rt_pct: numero,
  proximo_contato: z.string(), ultimo_contato: z.string(), versao_projeto: z.number(), desconto_pct: numero, pagamento: z.record(z.string(), z.unknown()),
  aprovacao_desconto_pct: numero.nullable(), aprovacao_situacao: z.enum(['pendente', 'aprovada', 'recusada']).nullable(),
  aprovacao_pedido_por: texto, aprovacao_decidido_por: texto, aprovacao_motivo: texto, motivo_perda: z.string().nullable(), retomar_em: z.string().nullable(),
  contrato_numero: z.string().nullable(), contrato_emitido_em: z.string().nullable(), contrato_emitido_por: texto,
  contrato_principal_id: z.string().nullable().optional(), // migração 16
  bloqueio_motivo: z.enum(MOTIVOS_BLOQUEIO).nullable(), bloqueio_previsao: z.string().nullable(), bloqueio_proxima_acao: z.string(),
  /** Colunas da fila e do briefing (migração 20261203000006); faltam enquanto ela não for aplicada. */
  pedido: z.unknown().optional(), briefing: z.unknown().optional(),
  /** Ordem manual do card (migração 20261204000010). */
  posicao: z.number().nullable().optional(),
  /** Versões apresentadas (migração 20261203000007). */
  versoes: z.unknown().optional(),
});
export const linhaConfiguracao = z.object({
  empresa: z.record(z.string(), z.unknown()), parametros: z.record(z.string(), z.unknown()), prazos: z.record(z.string(), z.unknown()),
  conta_fabrica_id: z.string().nullable(), proximo_contrato: z.number(), responsaveis: z.record(z.string(), z.unknown()),
  modelo_briefing: z.unknown().optional(),
  cores: z.unknown().optional(),
});

export type LinhaNegocio = z.infer<typeof linhaNegocio>;
export type LinhaConfiguracao = z.infer<typeof linhaConfiguracao>;

const empresaSchema = z.object({
  cabecalho: z.string(), razaoSocial: z.string(), cnpj: z.string(), endereco: z.string(), enderecoLoja: z.string(), cidade: z.string(),
  fabrica: z.string(), origemFabrica: z.string(), foro: z.string(),
});
const prazosSchema = z.object({ entregaDias: z.number(), inicioMontagemDiasUteis: z.number(), conclusaoMontagemDias: z.number(), avariaDias: z.number(), validadeOrcamentoDias: z.number() });
const pagamentoSchema = z.object({
  entradaValor: z.number().optional(), descontoValor: z.number().optional(), notaFiscalPct: z.number().optional(), semJurosForaDoPadrao: z.boolean().optional(),
  excecao: z.object({
    situacao: z.enum(['pendente', 'aprovada', 'recusada']), pedidoPor: z.string(), decididoPor: z.string().optional(), motivo: z.string().optional(),
    semJurosAte: z.number(), entradaVezes: z.number(), entradaMinima: z.number(),
  }).optional().catch(undefined), // um pedido torto não derruba o plano inteiro
  entradaVezes: z.number(), dataPedidoFabrica: z.string(), contaEntradaId: z.string(),
  modalidade: z.enum(['pix', 'cartao']), parcelasSaldo: z.number(), diaVencimento: z.number(), contaSaldoId: z.string(),
  parametros: z.record(z.string(), z.unknown()).optional(),
});
const responsaveisSchema = z.object(Object.fromEntries(ETAPAS_PLANEJADOS.map((e) => [e, z.enum(PAPEIS_DE_ETAPA)])));

/** Data (AAAA-MM-DD) de um carimbo do banco. */
const soData = (iso: string): string => iso.slice(0, 10);

const partesSchema = z.object({
  cep: z.string(), logradouro: z.string(), numero: z.string(), complemento: z.string(), bairro: z.string(), cidade: z.string(), uf: z.string(),
});
const partesDaLinha = (v: unknown): EnderecoPartes | undefined => { const r = partesSchema.safeParse(v); return r.success ? r.data : undefined; };

export function clienteDaLinha(l: z.infer<typeof linhaCliente>): Cliente {
  return {
    id: l.id, tipoPessoa: l.tipo_pessoa, nome: l.nome, telefone: l.telefone, email: l.email, documento: l.documento, endereco: l.endereco, enderecoObra: l.endereco_obra,
    enderecoPartes: partesDaLinha(l.endereco_partes), enderecoObraPartes: partesDaLinha(l.endereco_obra_partes), origem: l.origem,
  };
}

/** As partes do endereço só vão quando existem: cadastro sem partes grava como antes da migração 11. */
export function linhaDoCliente(c: Cliente): Record<string, unknown> {
  return {
    id: c.id, tipo_pessoa: c.tipoPessoa, nome: c.nome, telefone: c.telefone, email: c.email, documento: c.documento, endereco: c.endereco, endereco_obra: c.enderecoObra, origem: c.origem,
    ...(c.enderecoPartes || c.enderecoObraPartes ? { endereco_partes: c.enderecoPartes ?? null, endereco_obra_partes: c.enderecoObraPartes ?? null } : {}),
  };
}

export function profissionalDaLinha(l: z.infer<typeof linhaProfissional>): Profissional {
  return {
    id: l.id, tipo: l.tipo, nome: l.nome, escritorio: l.escritorio, telefone: l.telefone, email: l.email, documento: l.documento,
    chavePix: l.chave_pix, percentualPadrao: l.percentual_padrao ?? undefined, ativo: l.ativo, perfilId: l.perfil_id ?? undefined,
  };
}

export function linhaDoProfissional(p: Profissional): Record<string, unknown> {
  return {
    id: p.id, tipo: p.tipo, nome: p.nome, escritorio: p.escritorio, telefone: p.telefone, email: p.email, documento: p.documento,
    chave_pix: p.chavePix, percentual_padrao: p.percentualPadrao ?? null, ativo: p.ativo,
  };
}

export function contaDaLinha(l: z.infer<typeof linhaConta>): ContaBancaria {
  return { id: l.id, apelido: l.apelido, banco: l.banco, agencia: l.agencia, conta: l.conta, titular: l.titular, documento: l.documento };
}

export function ambienteDaLinha(l: z.infer<typeof linhaAmbiente>): Ambiente {
  return { id: l.id, ordem: l.ordem, nome: l.nome, custoFabrica: l.custo_fabrica, cor: l.cor, puxador: l.puxador, ferragem: l.ferragem, observacao: l.observacao, ativo: l.ativo };
}

export function atividadeDaLinha(l: z.infer<typeof linhaAtividade>): Atividade {
  return { id: l.id, data: l.data, tipo: l.tipo, texto: l.texto, autor: l.autor_nome };
}

export function auditoriaDaLinha(l: z.infer<typeof linhaAuditoria>): RegistroAuditoria {
  return { id: String(l.id), data: l.data, usuario: l.usuario_nome, acao: l.acao, detalhe: l.detalhe };
}

/** O banco guarda 'AAAA-MM-DD HH:MM:SS' (sem fuso); o domínio usa 'AAAA-MM-DDTHH:mm'. */
export function compromissoDaLinha(l: z.infer<typeof linhaCompromisso>): Compromisso {
  return {
    id: l.id, tipo: l.tipo, status: l.status, inicio: l.inicio ? l.inicio.replace(' ', 'T').slice(0, 16) : '', duracaoMin: l.duracao_min,
    local: l.local, responsavel: l.responsavel, observacao: l.observacao,
  };
}

export function linhaDoCompromisso(negocioId: string, c: Compromisso): Record<string, unknown> {
  return {
    id: c.id, negocio_id: negocioId, tipo: c.tipo, status: c.status, inicio: c.inicio === '' ? null : `${c.inicio}:00`, duracao_min: c.duracaoMin,
    local: c.local, responsavel: c.responsavel, observacao: c.observacao,
  };
}

/** Pagamento guardado em jsonb; campos que faltarem voltam ao plano padrão. */
export function pagamentoDaLinha(bruto: Record<string, unknown>, padrao: PlanoPagamento): PlanoPagamento {
  const r = pagamentoSchema.safeParse({ ...padrao, ...bruto });
  if (!r.success) return padrao;
  const { entradaValor, descontoValor, parametros, ...resto } = r.data;
  const comDesconto = descontoValor === undefined ? resto : { ...resto, descontoValor };
  const comEntrada = entradaValor === undefined ? comDesconto : { ...comDesconto, entradaValor };
  return parametros === undefined ? comEntrada : { ...comEntrada, parametros: parametrosDaLinha(parametros) };
}

/** Parâmetros guardados em jsonb; chaves conhecidas por cima do padrão. */
export function parametrosDaLinha(bruto: Record<string, unknown>): Parametros {
  const p: Record<string, number> = { ...PARAMETROS_PADRAO };
  for (const chave of Object.keys(PARAMETROS_PADRAO)) {
    const v = bruto[chave];
    if (typeof v === 'number' && Number.isFinite(v)) p[chave] = v;
  }
  return { ...PARAMETROS_PADRAO, ...p };
}

export function configuracaoDaLinha(l: LinhaConfiguracao, contas: readonly ContaBancaria[], padrao: Configuracao): Configuracao {
  const empresa = empresaSchema.safeParse(l.empresa);
  const prazos = prazosSchema.safeParse(l.prazos);
  const responsaveis = responsaveisSchema.safeParse({ ...RESPONSAVEIS_PADRAO, ...l.responsaveis });
  return {
    empresa: empresa.success ? empresa.data : padrao.empresa,
    parametros: parametrosDaLinha(l.parametros),
    prazos: prazos.success ? prazos.data : padrao.prazos,
    contas,
    contaFabricaId: l.conta_fabrica_id ?? '',
    proximoContrato: l.proximo_contrato,
    responsaveis: responsaveis.success ? { ...RESPONSAVEIS_PADRAO, ...responsaveis.data } : RESPONSAVEIS_PADRAO,
    modeloBriefing: modeloDaLinha(l.modelo_briefing),
    cores: coresDaLinha(l.cores),
    // Guardado dentro de parametros (jsonb), que o banco lê na migração 15; só "false" desliga.
    vendedorVeTodoFunil: l.parametros['vendedorVeTodoFunil'] !== false,
  };
}

const TIPO_DA_CAPTACAO: Readonly<Record<TipoCaptacao, TipoProfissional>> = { vendedora: 'vendedora', arquiteto: 'arquiteto', indicador: 'indicador' };

/** Nome ↔ id dos profissionais. */
export interface Equipe {
  readonly nomeDe: (id: string | null) => string;
  readonly idDe: (tipo: TipoProfissional, nome: string) => string | null;
}

/** Busca por mapa (uma passada), não por lista: com milhares de negócios a montagem fica linear. */
export function equipeDe(profissionais: readonly Profissional[]): Equipe {
  const nomes = new Map(profissionais.map((p) => [p.id, p.nome]));
  const ids = new Map<string, string>();
  for (const p of profissionais) if (!ids.has(`${p.tipo}|${p.nome}`)) ids.set(`${p.tipo}|${p.nome}`, p.id);
  return {
    nomeDe: (id) => (id === null ? '' : nomes.get(id) ?? ''),
    idDe: (tipo, nome) => (nome === '' ? null : ids.get(`${tipo}|${nome}`) ?? null),
  };
}

export interface FilhosDoNegocio {
  readonly ambientes: readonly Ambiente[];
  readonly atividades: readonly Atividade[];
  readonly compromissos: readonly Compromisso[];
}

function aprovacaoDaLinha(l: LinhaNegocio): Negocio['aprovacao'] {
  if (!l.aprovacao_situacao) return undefined;
  return {
    descontoPct: l.aprovacao_desconto_pct ?? l.desconto_pct, situacao: l.aprovacao_situacao, pedidoPor: l.aprovacao_pedido_por,
    decididoPor: l.aprovacao_decidido_por || undefined, motivo: l.aprovacao_motivo || undefined,
  };
}

function bloqueioDaLinha(l: LinhaNegocio): Negocio['bloqueio'] {
  if (!l.bloqueio_motivo || !l.bloqueio_previsao) return undefined;
  return { motivo: l.bloqueio_motivo, previsao: l.bloqueio_previsao, proximaAcao: l.bloqueio_proxima_acao, desde: soData(l.etapa_desde) };
}

export function negocioDaLinha(l: LinhaNegocio, filhos: FilhosDoNegocio, equipe: Equipe, padrao: PlanoPagamento): Negocio {
  return {
    id: l.id, clienteId: l.cliente_id, titulo: l.titulo, tipo: l.tipo, etapa: l.etapa, etapaDesde: soData(l.etapa_desde), status: l.status ?? 'novo',
    compromissos: filhos.compromissos, prazoProjeto: l.prazo_projeto ?? undefined, assinadoEm: l.assinado_em ?? undefined, situacao: l.situacao,
    vendedora: equipe.nomeDe(l.vendedora_id), projetista: equipe.nomeDe(l.projetista_id), captacaoTipo: l.captacao_tipo, captacao: equipe.nomeDe(l.captacao_id),
    arquiteto: equipe.nomeDe(l.arquiteto_id), rtPct: l.rt_pct, proximoContato: l.proximo_contato, ultimoContato: l.ultimo_contato,
    versaoProjeto: l.versao_projeto, ambientes: filhos.ambientes, descontoPct: l.desconto_pct, pagamento: pagamentoDaLinha(l.pagamento, padrao),
    contrato: l.contrato_numero ? { numero: l.contrato_numero, emitidoEm: l.contrato_emitido_em ?? '', emitidoPor: l.contrato_emitido_por, principalId: l.contrato_principal_id ?? undefined } : undefined,
    aprovacao: aprovacaoDaLinha(l), atividades: filhos.atividades, motivoPerda: l.motivo_perda ?? undefined, retomarEm: l.retomar_em ?? undefined,
    bloqueio: bloqueioDaLinha(l), pedido: pedidoDaLinha(l.pedido), briefing: briefingDaLinha(l.briefing), versoes: versoesDaLinha(l.versoes),
    posicao: l.posicao ?? undefined,
  };
}

export class ErroCadastro extends Error {}

function idObrigatorio(equipe: Equipe, tipo: TipoProfissional, nome: string, papel: string): string {
  const id = equipe.idDe(tipo, nome);
  if (!id) throw new ErroCadastro(`${papel} "${nome || 'sem nome'}" não está cadastrado(a) em Especificadores e equipe.`);
  return id;
}

function pessoasDoNegocio(n: Negocio, equipe: Equipe): Record<string, unknown> {
  return {
    vendedora_id: idObrigatorio(equipe, 'vendedora', n.vendedora, 'A vendedora'),
    projetista_id: equipe.idDe('projetista', n.projetista),
    captacao_tipo: n.captacaoTipo, captacao_id: idObrigatorio(equipe, TIPO_DA_CAPTACAO[n.captacaoTipo], n.captacao, 'Quem trouxe o cliente'),
    arquiteto_id: equipe.idDe('arquiteto', n.arquiteto),
  };
}

function bloqueioDoNegocio(b: Negocio['bloqueio']): Record<string, unknown> {
  return b ? { bloqueio_motivo: b.motivo, bloqueio_previsao: b.previsao, bloqueio_proxima_acao: b.proximaAcao } : { bloqueio_motivo: null, bloqueio_previsao: null, bloqueio_proxima_acao: '' };
}

/**
 * Colunas que o app grava direto no negócio. Aprovação, contrato e versão do projeto ficam de fora:
 * o banco só aceita essas mudanças pelas funções próprias.
 */
export function linhaDoNegocio(n: Negocio, equipe: Equipe): Record<string, unknown> {
  return {
    id: n.id, cliente_id: n.clienteId, titulo: n.titulo, tipo: n.tipo, etapa: n.etapa, status: n.etapa === 'contrato' ? null : n.status,
    prazo_projeto: n.prazoProjeto ?? null, assinado_em: n.assinadoEm ?? null, situacao: n.situacao, ...pessoasDoNegocio(n, equipe),
    rt_pct: n.rtPct, proximo_contato: n.proximoContato, ultimo_contato: n.ultimoContato, desconto_pct: n.descontoPct, pagamento: n.pagamento,
    motivo_perda: n.motivoPerda ?? null, retomar_em: n.retomarEm ?? null, ...bloqueioDoNegocio(n.bloqueio),
    // Só vão ao banco quando existem: assim o app continua gravando antes da migração da fila.
    ...(n.pedido ? { pedido: n.pedido } : {}), ...(n.briefing ? { briefing: n.briefing } : {}),
    ...(n.posicao !== undefined ? { posicao: n.posicao } : {}),
  };
}
