/**
 * DMC:    FTT-30-80-00-210A
 * Título: Comercial › Fila e briefing › Fórmulas do briefing (leitura, conferência e conta)
 * BREX:   FTT-00-00-00-022A
 *
 * Parser próprio, sem eval: números, campos, + - * /, parênteses e as funções soma, media, maximo,
 * minimo e contar (só nos gerais, sobre um campo dos ambientes). Divisão por zero dá vazio (null).
 */

export const FUNCOES = ['soma', 'media', 'maximo', 'minimo', 'contar'] as const;
export type Funcao = (typeof FUNCOES)[number];

export type No =
  | { readonly t: 'num'; readonly v: number }
  | { readonly t: 'campo'; readonly k: string }
  | { readonly t: 'func'; readonly f: Funcao; readonly k: string }
  | { readonly t: 'neg'; readonly a: No }
  | { readonly t: 'op'; readonly o: '+' | '-' | '*' | '/'; readonly a: No; readonly b: No };

export class ErroFormula extends Error {}

const MAX_TOKENS = 400;
const TOKEN = /\s*(\d+(?:[.,]\d+)?|[a-z_][a-z0-9_]*|[-+*/(),])/y;

export function tokens(formula: string): string[] {
  const lista: string[] = [];
  TOKEN.lastIndex = 0;
  const fim = formula.trimEnd().length;
  while (TOKEN.lastIndex < fim && lista.length < MAX_TOKENS) {
    const m = TOKEN.exec(formula);
    if (!m?.[1]) throw new ErroFormula(`Não entendi a fórmula perto de "${formula.slice(TOKEN.lastIndex, TOKEN.lastIndex + 10).trim()}".`);
    lista.push(m[1]);
  }
  if (TOKEN.lastIndex < fim) throw new ErroFormula('A fórmula é longa demais.');
  return lista;
}

const ehFuncao = (s: string): s is Funcao => FUNCOES.some((f) => f === s);

/** Descida recursiva: expressão → termo (+ -) → fator (* /) → unário → primário. */
class Leitor {
  private pos = 0;
  constructor(private readonly toks: readonly string[]) {}
  private olhar(): string | undefined { return this.toks[this.pos]; }
  private tomar(esperado?: string): string {
    const t = this.toks[this.pos];
    if (t === undefined || (esperado !== undefined && t !== esperado)) throw new ErroFormula(esperado ? `Faltou "${esperado}" na fórmula.` : 'A fórmula terminou antes da hora.');
    this.pos += 1;
    return t;
  }
  ler(): No {
    const no = this.expressao();
    if (this.pos < this.toks.length) throw new ErroFormula(`Sobrou "${this.toks[this.pos] ?? ''}" no fim da fórmula.`);
    return no;
  }
  private expressao(): No {
    let a = this.termo();
    for (let o = this.olhar(); o === '+' || o === '-'; o = this.olhar()) { this.tomar(); a = { t: 'op', o, a, b: this.termo() }; }
    return a;
  }
  private termo(): No {
    let a = this.unario();
    for (let o = this.olhar(); o === '*' || o === '/'; o = this.olhar()) { this.tomar(); a = { t: 'op', o, a, b: this.unario() }; }
    return a;
  }
  private unario(): No {
    if (this.olhar() === '-') { this.tomar(); return { t: 'neg', a: this.unario() }; }
    return this.primario();
  }
  private primario(): No {
    const t = this.tomar();
    if (t === '(') { const no = this.expressao(); this.tomar(')'); return no; }
    if (/^\d/.test(t)) return { t: 'num', v: Number(t.replace(',', '.')) };
    if (!/^[a-z_]/.test(t)) throw new ErroFormula(`"${t}" fora do lugar na fórmula.`);
    if (this.olhar() !== '(') return { t: 'campo', k: t };
    if (!ehFuncao(t)) throw new ErroFormula(`Não conheço a função ${t}(). Use soma, media, maximo, minimo ou contar.`);
    this.tomar('(');
    const k = this.tomar();
    if (!/^[a-z_]/.test(k)) throw new ErroFormula(`${t}() precisa do nome de um campo dos ambientes.`);
    this.tomar(')');
    return { t: 'func', f: t, k };
  }
}

export function lerFormula(formula: string): No {
  if (formula.trim() === '') throw new ErroFormula('A fórmula está vazia.');
  return new Leitor(tokens(formula.toLowerCase())).ler();
}

/** Campos e funções usados (para conferir e para achar ciclos). */
export function referencias(no: No): { readonly campos: string[]; readonly funcoes: { f: Funcao; k: string }[] } {
  switch (no.t) {
    case 'num': return { campos: [], funcoes: [] };
    case 'campo': return { campos: [no.k], funcoes: [] };
    case 'func': return { campos: [], funcoes: [{ f: no.f, k: no.k }] };
    case 'neg': return referencias(no.a);
    case 'op': {
      const a = referencias(no.a);
      const b = referencias(no.b);
      return { campos: [...a.campos, ...b.campos], funcoes: [...a.funcoes, ...b.funcoes] };
    }
  }
}

export interface Contexto {
  /** Valor numérico do campo, ou null se vazio. */
  readonly campo: (k: string) => number | null;
  /** Agregação sobre os ambientes (só nos gerais). */
  readonly agregar: (f: Funcao, k: string) => number | null;
}

function operar(o: '+' | '-' | '*' | '/', a: number, b: number): number | null {
  if (o === '+') return a + b;
  if (o === '-') return a - b;
  if (o === '*') return a * b;
  return b === 0 ? null : a / b;
}

/** Conta. Campo vazio conta como zero numa soma, mas se nada da conta tiver valor o resultado é vazio. */
export function avaliar(no: No, ctx: Contexto): number | null {
  switch (no.t) {
    case 'num': return no.v;
    case 'campo': return ctx.campo(no.k);
    case 'func': return ctx.agregar(no.f, no.k);
    case 'neg': { const a = avaliar(no.a, ctx); return a === null ? null : -a; }
    case 'op': return avaliarOperacao(no, ctx);
  }
}

function avaliarOperacao(no: Extract<No, { t: 'op' }>, ctx: Contexto): number | null {
  const a = avaliar(no.a, ctx);
  const b = avaliar(no.b, ctx);
  if (a === null && b === null) return null;
  const r = operar(no.o, a ?? 0, b ?? 0);
  return r === null || !Number.isFinite(r) ? null : r;
}

export function agregarValores(f: Funcao, valores: readonly (number | null)[]): number | null {
  const v = valores.filter((x): x is number => x !== null);
  if (f === 'contar') return v.length;
  if (v.length === 0) return null;
  if (f === 'soma') return v.reduce((s, x) => s + x, 0);
  if (f === 'media') return v.reduce((s, x) => s + x, 0) / v.length;
  return f === 'maximo' ? Math.max(...v) : Math.min(...v);
}
