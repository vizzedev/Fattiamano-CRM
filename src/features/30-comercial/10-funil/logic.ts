/**
 * DMC:    FTT-30-10-05-200A
 * Título: Comercial › Funil › Contexto na URL e colunas por status de cada etapa (workspaces)
 * BREX:   FTT-00-00-00-022A
 *
 * O funil escolhido, as pessoas e os clientes filtrados e a visão ficam no endereço da página: voltar, recarregar
 * e abrir por link dão a mesma tela. Cada etapa aberta como workspace mostra os mesmos negócios do
 * funil, espalhados em colunas pelos status daquela etapa.
 */
import { FUNIS, type Funil } from '../00-base/funis';
import { statusDoNegocio } from '../00-base/etapas';
import { ETAPAS_PLANEJADOS, type Etapa, type Negocio, type Profissional, type StatusEtapa } from '../00-base/schemas';

export type Visao = 'kanban' | 'tabela';

export interface ContextoFunil {
  readonly funil: Funil;
  /** Pessoas escolhidas no filtro (vazio = todos). */
  readonly pessoas: readonly string[];
  /** Clientes escolhidos na busca (vazio = todos). */
  readonly clientes: readonly string[];
  readonly visao: Visao;
}

/** Valores repetidos do endereço, sem vazios nem duplicados, com limite de tamanho e quantidade. */
function lista(params: URLSearchParams, chave: string): string[] {
  return [...new Set(params.getAll(chave).map((p) => p.trim().slice(0, 80)).filter(Boolean))].slice(0, 20);
}

/**
 * Filtro da busca do funil: com pessoas escolhidas, o item precisa ser de uma delas; com clientes
 * escolhidos, precisa ser de um deles. Escolher pessoa e cliente junta as duas condições.
 */
export function passaNoFiltro(pessoas: readonly string[], clientes: readonly string[], pessoasDoItem: readonly string[], clienteDoItem: string): boolean {
  return (pessoas.length === 0 || pessoas.some((p) => pessoasDoItem.includes(p))) && (clientes.length === 0 || clientes.includes(clienteDoItem));
}

const FUNIL_PADRAO: Funil = 'planejados';

/** Lê o contexto do endereço; o que faltar ou vier errado volta ao padrão. */
export function lerContexto(params: URLSearchParams, visaoPadrao: Visao): ContextoFunil {
  const funil = FUNIS.find((f) => f === params.get('funil')) ?? FUNIL_PADRAO;
  const v = params.get('visao');
  const visao: Visao = v === 'tabela' || v === 'kanban' ? v : visaoPadrao;
  return { funil, pessoas: lista(params, 'pessoa'), clientes: lista(params, 'cliente'), visao };
}

/** Parâmetros do endereço para o contexto; o funil padrão não aparece, para o link ficar curto. */
export function paramsDoContexto(c: ContextoFunil): URLSearchParams {
  const p = new URLSearchParams();
  if (c.funil !== FUNIL_PADRAO) p.set('funil', c.funil);
  for (const pessoa of c.pessoas) p.append('pessoa', pessoa);
  for (const cliente of c.clientes) p.append('cliente', cliente);
  p.set('visao', c.visao);
  return p;
}

/** Etapa vinda do endereço, se for uma das 9. */
export function etapaDaRota(valor: string | undefined): Etapa | undefined {
  return ETAPAS_PLANEJADOS.find((e) => e === valor);
}

/** O que acontece ao soltar um card numa coluna do workspace. */
export type Alvo =
  | { readonly tipo: 'status'; readonly status: StatusEtapa }
  | { readonly tipo: 'assinar' }
  | { readonly tipo: 'nenhum'; readonly motivo: string };

export interface Faixa {
  readonly id: string;
  readonly rotulo: string;
  readonly alvo: Alvo;
}

const status = (s: StatusEtapa): Alvo => ({ tipo: 'status', status: s });
const nenhum = (motivo: string): Alvo => ({ tipo: 'nenhum', motivo });

const CALCULADO = 'Este status muda sozinho, pelo que acontece na mesa de negociação.';
const PELA_DATA = 'A coluna vem da data de retomar. Mude a data no card.';
const PELO_STATUS = 'Use o status do card para escolher entre não compareceu e cancelado.';

const FAIXAS_COMPROMISSO: readonly Faixa[] = [
  { id: 'a_agendar', rotulo: 'A agendar', alvo: status('a_agendar') },
  { id: 'agendado', rotulo: 'Agendado', alvo: status('agendado') },
  { id: 'realizado', rotulo: 'Realizado', alvo: status('realizado') },
  { id: 'nao_aconteceu', rotulo: 'Faltou ou cancelou', alvo: nenhum(PELO_STATUS) },
];

/** Colunas do workspace de cada etapa, na ordem em que o trabalho anda. */
export const FAIXAS_DA_ETAPA: Readonly<Record<Etapa, readonly Faixa[]>> = {
  lead: [
    { id: 'novo', rotulo: 'Novo', alvo: status('novo') },
    { id: 'em_contato', rotulo: 'Em contato', alvo: status('em_contato') },
    { id: 'qualificado', rotulo: 'Qualificado', alvo: status('qualificado') },
  ],
  visita: FAIXAS_COMPROMISSO,
  briefing: FAIXAS_COMPROMISSO,
  projeto: [
    { id: 'em_desenvolvimento', rotulo: 'Desenvolvendo', alvo: status('em_desenvolvimento') },
    { id: 'pronto', rotulo: 'Pronto', alvo: status('pronto') },
  ],
  apresentacao: FAIXAS_COMPROMISSO,
  ajustes: [
    { id: 'em_revisao', rotulo: 'Em revisão', alvo: status('em_revisao') },
    { id: 'versao_pronta', rotulo: 'Nova versão pronta', alvo: status('versao_pronta') },
  ],
  negociacao: [
    { id: 'em_negociacao', rotulo: 'Em negociação', alvo: nenhum(CALCULADO) },
    { id: 'aguardando_aprovacao', rotulo: 'Aguardando aprovação', alvo: nenhum(CALCULADO) },
    { id: 'aprovado', rotulo: 'Desconto aprovado', alvo: nenhum(CALCULADO) },
  ],
  contrato: [
    { id: 'emitido', rotulo: 'Emitido', alvo: nenhum('Volta para Emitido só pela gestão, na tela do negócio.') },
    { id: 'assinado', rotulo: 'Assinado', alvo: { tipo: 'assinar' } },
  ],
  nutricao: [
    { id: 'agora', rotulo: 'Retomar agora', alvo: nenhum(PELA_DATA) },
    { id: 'semana', rotulo: 'Nos próximos 7 dias', alvo: nenhum(PELA_DATA) },
    { id: 'depois', rotulo: 'Depois', alvo: nenhum(PELA_DATA) },
  ],
};

const AGENDADOS: ReadonlySet<StatusEtapa> = new Set<StatusEtapa>(['agendado', 'confirmado', 'remarcado']);
const NAO_ACONTECEU: ReadonlySet<StatusEtapa> = new Set<StatusEtapa>(['nao_compareceu', 'cancelado']);

/** Soma dias a uma data 'AAAA-MM-DD' (sem fuso: a conta é em UTC dos dois lados). */
export function somarDias(dia: string, dias: number): string {
  const d = new Date(`${dia}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

function faixaDaNutricao(n: Negocio, hoje: string): string {
  if (n.retomarEm === undefined || n.retomarEm <= hoje) return 'agora';
  return n.retomarEm <= somarDias(hoje, 7) ? 'semana' : 'depois';
}

function faixaDoStatus(s: StatusEtapa): string {
  if (AGENDADOS.has(s)) return 'agendado';
  if (NAO_ACONTECEU.has(s)) return 'nao_aconteceu';
  return s === 'a_emitir' ? 'emitido' : s;
}

/** Em qual coluna do workspace o negócio aparece. `hoje` = 'AAAA-MM-DD' no horário da loja. */
export function faixaDoNegocio(n: Negocio, hoje: string): string {
  if (n.etapa === 'nutricao') return faixaDaNutricao(n, hoje);
  return faixaDoStatus(statusDoNegocio(n));
}

/** Por que não dá para soltar o card nessa coluna (vazio quando dá). */
export function impedimentoDaFaixa(n: Negocio, faixa: Faixa, hoje: string): string {
  if (faixaDoNegocio(n, hoje) === faixa.id) return '';
  if (faixa.alvo.tipo === 'nenhum') return faixa.alvo.motivo;
  if (faixa.alvo.tipo === 'assinar' && !n.contrato) return 'Só contrato emitido pode ser marcado como assinado.';
  return '';
}

/** Etapa anterior e seguinte na ordem do funil escolhido (para o atalho do workspace). */
export function vizinhasNoFunil(etapas: readonly Etapa[], etapa: Etapa): { readonly antes?: Etapa | undefined; readonly depois?: Etapa | undefined } {
  const i = etapas.indexOf(etapa);
  const n = etapas.length;
  if (i < 0 || n < 2) return {};
  // Dá a volta: depois da última vem a primeira, e antes da primeira, a última.
  return { antes: etapas.at((i - 1 + n) % n), depois: etapas.at((i + 1) % n) };
}

/**
 * Cards de uma coluna na ordem em que aparecem: primeiro os que têm posição manual (menor em cima),
 * depois os outros na ordem em que vieram (mais novos primeiro). A ordem é estável.
 */
export function ordenarNaColuna<T extends { readonly posicao?: number | undefined }>(lista: readonly T[]): T[] {
  return lista
    .map((item, i) => ({ item, i }))
    .sort((a, b) => {
      const pa = a.item.posicao;
      const pb = b.item.posicao;
      if (pa !== undefined && pb !== undefined) return pa - pb || a.i - b.i;
      if (pa !== undefined) return -1;
      if (pb !== undefined) return 1;
      return a.i - b.i;
    })
    .map(({ item }) => item);
}

const PASSO = 1024;
const FOLGA_MINIMA = 1e-6;

/** Renumera a coluna inteira (com o card já no lugar novo), de PASSO em PASSO. */
function renumerar(ids: readonly string[]): Map<string, number> {
  return new Map(ids.map((id, i) => [id, (i + 1) * PASSO]));
}

/**
 * Posições a gravar quando o card `id` é solto na posição `indice` de uma coluna. `coluna` é a
 * coluna de destino já ordenada, sem o card arrastado. Quase sempre só o card muda (ganha um número
 * entre os vizinhos); a coluna inteira é renumerada só quando um vizinho ainda não tem posição ou
 * não sobra espaço entre os dois.
 */
export function posicoesAoSoltar(coluna: readonly { readonly id: string; readonly posicao?: number | undefined }[], id: string, indice: number): Map<string, number> {
  const i = Math.max(0, Math.min(indice, coluna.length));
  const antes = coluna[i - 1];
  const depois = coluna[i];
  const ids = [...coluna.slice(0, i).map((c) => c.id), id, ...coluna.slice(i).map((c) => c.id)];
  if (antes === undefined && depois === undefined) return new Map([[id, PASSO]]);
  if (antes === undefined) return depois?.posicao !== undefined ? new Map([[id, depois.posicao - PASSO]]) : renumerar(ids);
  if (antes.posicao === undefined) return renumerar(ids);
  if (depois === undefined || depois.posicao === undefined) return new Map([[id, antes.posicao + PASSO]]);
  const meio = (antes.posicao + depois.posicao) / 2;
  return depois.posicao - antes.posicao > FOLGA_MINIMA ? new Map([[id, meio]]) : renumerar(ids);
}

/**
 * Posições ao soltar `id` na coluna (já na ordem da tela, podendo conter o próprio card). Se ele cai
 * no mesmo lugar de onde saiu, não muda nada.
 */
export function reposicionar(coluna: readonly { readonly id: string; readonly posicao?: number | undefined }[], id: string, indice: number): Map<string, number> {
  const de = coluna.findIndex((c) => c.id === id);
  const sem = coluna.filter((c) => c.id !== id);
  if (de === Math.max(0, Math.min(indice, sem.length))) return new Map();
  return posicoesAoSoltar(sem, id, indice);
}

const DIA_MS = 86_400_000;

/** Dias inteiros de `hoje` até `iso` (negativo = passou). Datas 'AAAA-MM-DD…'. */
export function diasAte(iso: string, hoje: string): number {
  return Math.round((Date.parse(iso.slice(0, 10)) - Date.parse(hoje.slice(0, 10))) / DIA_MS);
}

/** Tempo curto para o card: "hoje", "9d", "2m", "1a"; o que já passou ganha "há". */
export function tempoCurto(iso: string, hoje: string): string {
  const d = diasAte(iso, hoje);
  if (d === 0) return 'hoje';
  const n = Math.abs(d);
  const texto = n < 60 ? `${n}d` : n < 365 ? `${Math.round(n / 30)}m` : `${Math.round(n / 365)}a`;
  return d < 0 ? `há ${texto}` : texto;
}

/** Dia curto de um compromisso: "hoje", "amanhã", "ontem" ou "05/12". */
export function diaCurto(iso: string, hoje: string): string {
  const d = diasAte(iso, hoje);
  if (d === 0) return 'hoje';
  if (d === 1) return 'amanhã';
  if (d === -1) return 'ontem';
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

/** Lista do botão "Vendedores": quem vende na equipe (ativo) mais quem aparece nos negócios, em ordem alfabética. */
export function vendedoresDoFiltro(negocios: readonly Pick<Negocio, 'vendedora'>[], equipe: readonly Pick<Profissional, 'tipo' | 'nome' | 'ativo'>[]): string[] {
  const daEquipe = equipe.filter((p) => p.tipo === 'vendedora' && p.ativo).map((p) => p.nome);
  return [...new Set([...daEquipe, ...negocios.map((n) => n.vendedora)].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

/**
 * Coluna "Fechado" do Kanban: negócio com contrato assinado (ganho) sai da coluna Contrato e vai para
 * ela. Não é uma etapa do banco: o negócio continua na etapa Contrato, só aparece separado no quadro.
 */
export const COLUNA_FECHADO = 'fechado';

export function estaFechado(n: Pick<Negocio, 'situacao'>): boolean {
  return n.situacao === 'ganho';
}

/** Em que coluna do Kanban do funil o negócio aparece. */
export function colunaNoQuadro(n: Pick<Negocio, 'situacao' | 'etapa'>): string {
  return estaFechado(n) ? COLUNA_FECHADO : `etapa:${n.etapa}`;
}
