/**
 * DMC:    FTT-30-80-00-200A
 * Título: Comercial › Fila e briefing › Briefing modular: modelo, chaves, contas, progresso e conferência
 * BREX:   FTT-00-00-00-022A
 *
 * As perguntas são da gestão (modelo); as respostas ficam no negócio. A chave de cada campo nasce do
 * rótulo e não muda depois: é por ela que as fórmulas e as respostas guardadas acham o campo.
 */
import { agregarValores, avaliar, ErroFormula, lerFormula, referencias, type Funcao } from './formula';

export const TIPOS_CAMPO = ['texto', 'texto_longo', 'numero', 'simnao', 'selecao', 'multipla', 'cor', 'calculado'] as const;
export type TipoCampo = (typeof TIPOS_CAMPO)[number];

export const ROTULO_TIPO: Readonly<Record<TipoCampo, string>> = {
  texto: 'Texto curto', texto_longo: 'Texto longo', numero: 'Número', simnao: 'Sim ou não',
  selecao: 'Escolha uma', multipla: 'Escolha várias', cor: 'Cor', calculado: 'Calculado',
};

export interface CampoBriefing {
  readonly id: string;
  readonly rotulo: string;
  readonly tipo: TipoCampo;
  readonly opcoes?: readonly string[] | undefined;
  readonly unidade?: string | undefined;
  readonly formula?: string | undefined;
  readonly ajuda?: string | undefined;
  readonly ativo: boolean;
}

export interface ModeloBriefing {
  readonly gerais: readonly CampoBriefing[];
  readonly porAmbiente: readonly CampoBriefing[];
}

export type ValorBriefing = string | number | boolean | readonly string[] | null;
export type Respostas = Readonly<Record<string, ValorBriefing>>;

export interface AmbienteBriefing {
  readonly id: string;
  readonly nome: string;
  readonly valores: Respostas;
}

export interface Briefing {
  readonly gerais: Respostas;
  readonly ambientes: readonly AmbienteBriefing[];
  readonly atualizadoPor: string;
  readonly atualizadoEm: string;
}

export type Parte = 'gerais' | 'porAmbiente';

const c = (id: string, rotulo: string, tipo: TipoCampo, extra: Partial<CampoBriefing> = {}): CampoBriefing => ({ id, rotulo, tipo, ativo: true, ...extra });

export const MODELO_DE_PARTIDA: ModeloBriefing = {
  gerais: [
    c('estilo', 'Estilo', 'multipla', { opcoes: ['Moderno', 'Clássico', 'Industrial', 'Minimalista', 'Rústico', 'Contemporâneo'] }),
    c('cor_base_da_casa', 'Cor base da casa', 'cor'),
    c('marca_de_ferragens', 'Marca de ferragens', 'selecao', { opcoes: ['Blum', 'Häfele', 'FGV', 'Tanto faz'] }),
    c('puxador', 'Puxador', 'texto'),
    c('led', 'LED', 'simnao'),
    c('eletros_embutidos', 'Eletros embutidos', 'multipla', { opcoes: ['Forno', 'Micro-ondas', 'Cooktop', 'Coifa', 'Geladeira', 'Lava-louças', 'Adega'] }),
    c('o_que_o_cliente_faz_questao', 'O que o cliente faz questão', 'texto_longo'),
    c('quanto_pensa_investir', 'Quanto pensa investir', 'numero', { unidade: 'R$' }),
    c('total_de_portas', 'Total de portas', 'calculado', { formula: 'soma(portas)', unidade: 'un' }),
    c('total_de_frentes', 'Total de frentes', 'calculado', { formula: 'soma(portas) + soma(gavetas)', unidade: 'un' }),
  ],
  porAmbiente: [
    c('cor_principal', 'Cor principal', 'cor'),
    c('cor_secundaria', 'Cor secundária', 'cor'),
    c('portas', 'Portas', 'numero', { unidade: 'un' }),
    c('gavetas', 'Gavetas', 'numero', { unidade: 'un' }),
    c('nichos', 'Nichos', 'numero', { unidade: 'un' }),
    c('frentes', 'Frentes', 'calculado', { formula: 'portas + gavetas', unidade: 'un' }),
    c('led', 'LED', 'simnao'),
    c('puxador', 'Puxador (se for diferente do geral)', 'texto'),
    c('observacoes', 'Observações', 'texto_longo'),
  ],
};

export const AMBIENTES_COMUNS = ['Cozinha', 'Lavanderia', 'Suíte', 'Closet', 'Dormitório', 'Banheiro', 'Home office', 'Sala', 'Área gourmet'];

export const BRIEFING_VAZIO: Briefing = { gerais: {}, ambientes: [], atualizadoPor: '', atualizadoEm: '' };

const MAX_SUFIXO = 99;

/** "Cor principal" → cor_principal (sem acento, minúsculo, _), c_ se começar com dígito, _2/_3 se repetir. */
export function chaveDoRotulo(rotulo: string, existentes: readonly string[]): string {
  const base = rotulo.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'campo';
  const chave = /^\d/.test(base) ? `c_${base}` : base;
  if (!existentes.includes(chave)) return chave;
  for (let i = 2; i <= MAX_SUFIXO; i += 1) if (!existentes.includes(`${chave}_${i}`)) return `${chave}_${i}`;
  return `${chave}_${Date.now()}`;
}

const ativos = (campos: readonly CampoBriefing[]): CampoBriefing[] => campos.filter((x) => x.ativo);

function numeroDe(v: ValorBriefing | undefined): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v.replace(',', '.')))) return Number(v.replace(',', '.'));
  return null;
}

function camposDaFormula(campo: CampoBriefing | undefined): string[] {
  if (campo?.tipo !== 'calculado') return [];
  try { return referencias(lerFormula(campo.formula ?? '')).campos; } catch { return []; }
}

/** true se o calculado depende de um ciclo (ele mesmo ou um campo que ele usa). */
function dependeDeCiclo(campos: readonly CampoBriefing[], k: string, caminho: ReadonlySet<string>): boolean {
  if (caminho.has(k)) return true;
  if (caminho.size > campos.length) return true;
  const proximo = new Set(caminho).add(k);
  return camposDaFormula(campos.find((x) => x.id === k)).some((r) => dependeDeCiclo(campos, r, proximo));
}

/** Valor de um campo (resolvendo calculados, sem travar em ciclo: ciclo dá vazio). */
function resolver(campos: readonly CampoBriefing[], valores: Respostas, agregar: (f: Funcao, k: string) => number | null) {
  const cache = new Map<string, number | null>();
  const valor = (k: string): number | null => {
    const campo = campos.find((x) => x.id === k);
    if (!campo || campo.tipo !== 'calculado') return numeroDe(valores[k]);
    if (cache.has(k)) return cache.get(k) ?? null;
    let r: number | null = null;
    if (!dependeDeCiclo(campos, k, new Set())) {
      try { r = avaliar(lerFormula(campo.formula ?? ''), { campo: valor, agregar }); } catch { r = null; }
    }
    cache.set(k, r);
    return r;
  };
  return valor;
}

const semAgregar = (): null => null;

export function calcularAmbiente(modelo: ModeloBriefing, valores: Respostas): Readonly<Record<string, number | null>> {
  const valor = resolver(ativos(modelo.porAmbiente), valores, semAgregar);
  return Object.fromEntries(ativos(modelo.porAmbiente).filter((x) => x.tipo === 'calculado').map((x) => [x.id, valor(x.id)]));
}

export function calcularGerais(modelo: ModeloBriefing, b: Briefing): Readonly<Record<string, number | null>> {
  const doAmbiente = b.ambientes.map((a) => resolver(ativos(modelo.porAmbiente), a.valores, semAgregar));
  const agregar = (f: Funcao, k: string): number | null => agregarValores(f, doAmbiente.map((v) => v(k)));
  const valor = resolver(ativos(modelo.gerais), b.gerais, agregar);
  return Object.fromEntries(ativos(modelo.gerais).filter((x) => x.tipo === 'calculado').map((x) => [x.id, valor(x.id)]));
}

export function respondido(v: ValorBriefing | undefined): boolean {
  if (v === null || v === undefined) return false;
  if (typeof v === 'string') return v.trim() !== '';
  if (Array.isArray(v)) return v.length > 0;
  return true;
}

/** Respostas dadas sobre o total de perguntas (calculados e desligados não contam). */
export function progressoDoBriefing(modelo: ModeloBriefing, b: Briefing): { readonly feitas: number; readonly total: number } {
  const perguntas = (campos: readonly CampoBriefing[]) => ativos(campos).filter((x) => x.tipo !== 'calculado');
  const gerais = perguntas(modelo.gerais);
  const porAmbiente = perguntas(modelo.porAmbiente);
  const feitas = gerais.filter((x) => respondido(b.gerais[x.id])).length
    + b.ambientes.reduce((s, a) => s + porAmbiente.filter((x) => respondido(a.valores[x.id])).length, 0);
  return { feitas, total: gerais.length + porAmbiente.length * b.ambientes.length };
}

/** Confere a fórmula de um campo; devolve o motivo em português, ou '' se estiver certa. */
export function conferirFormula(formula: string, onde: Parte, modelo: ModeloBriefing, proprio: string): string {
  try {
    const refs = referencias(lerFormula(formula));
    const daParte = (onde === 'gerais' ? modelo.gerais : modelo.porAmbiente).map((x) => x.id);
    if (refs.campos.includes(proprio)) return 'A fórmula não pode usar o próprio campo.';
    const falta = refs.campos.find((k) => !daParte.includes(k));
    if (falta) return `Não há campo ${falta} ${onde === 'gerais' ? 'nos gerais' : 'no ambiente'}.`;
    if (onde === 'porAmbiente' && refs.funcoes.length > 0) return 'Funções como soma() só valem nos campos gerais.';
    const semAmbiente = refs.funcoes.find((x) => !modelo.porAmbiente.some((y) => y.id === x.k));
    return semAmbiente ? `Não há campo ${semAmbiente.k} nos ambientes para ${semAmbiente.f}().` : '';
  } catch (e) {
    return e instanceof ErroFormula ? e.message : 'Fórmula inválida.';
  }
}

function problemasDaParte(modelo: ModeloBriefing, parte: Parte): string[] {
  const nome = parte === 'gerais' ? 'Gerais' : 'Por ambiente';
  const campos = modelo[parte];
  const erros: string[] = [];
  campos.forEach((x, i) => {
    if (x.rotulo.trim() === '') erros.push(`${nome}: o campo ${i + 1} está sem nome.`);
    if (campos.findIndex((y) => y.id === x.id) !== i) erros.push(`${nome}: a chave ${x.id} está repetida.`);
    erros.push(...problemasDoCampo(x, `${nome}: "${x.rotulo || `campo ${i + 1}`}"`, parte, modelo));
  });
  return erros;
}

function problemasDoCampo(x: CampoBriefing, onde: string, parte: Parte, modelo: ModeloBriefing): string[] {
  if ((x.tipo === 'selecao' || x.tipo === 'multipla') && (x.opcoes ?? []).length === 0) return [`${onde} precisa de opções.`];
  const motivo = x.tipo === 'calculado' ? conferirFormula(x.formula ?? '', parte, modelo, x.id) : '';
  return motivo ? [`${onde}: ${motivo}`] : [];
}

/** Limpa rótulos e opções (trim, sem linhas vazias). */
export function limparModelo(modelo: ModeloBriefing): ModeloBriefing {
  const limpar = (x: CampoBriefing): CampoBriefing => ({
    ...x, rotulo: x.rotulo.trim(), ...(x.opcoes ? { opcoes: x.opcoes.map((o) => o.trim()).filter(Boolean) } : {}),
  });
  return { gerais: modelo.gerais.map(limpar), porAmbiente: modelo.porAmbiente.map(limpar) };
}

/** Lista de problemas que impedem salvar o modelo (vazia = pode salvar). */
export function problemasDoModelo(modelo: ModeloBriefing): string[] {
  const limpo = limparModelo(modelo);
  return [...problemasDaParte(limpo, 'gerais'), ...problemasDaParte(limpo, 'porAmbiente')];
}
