/**
 * DMC:    FTT-30-90-00-200A
 * Título: Comercial › Promob › Leitura do .txt exportado (peças, avulsos, total e avisos)
 * BREX:   FTT-00-00-00-022A
 *
 * Regras puras: a tela lê o arquivo e entrega o texto (ou os pedaços do PDF, em leituraPdf.ts).
 */

export const MAX_LINHAS = 50_000;
export const MAX_PECAS = 20_000;

export interface PecaDoPromob {
  readonly item: number;
  readonly quantidade: number;
  /** "PA901 CIN": costuma terminar no código da cor. Vazia no avulso. */
  readonly referencia: string;
  /** Traz a marca da ferragem e o tipo de puxador. */
  readonly descricao: string;
  /** "15.3x2700x650" */
  readonly dimensoes: string;
  /** Custo da linha inteira (quantidade incluída). */
  readonly preco: number;
  /** "ACESSORIOS" (só no PDF). */
  readonly secao: string | null;
  /** Lançado à mão no Promob: dimensão 0x0x0. */
  readonly avulso: boolean;
}

export interface LeituraDoPromob {
  /** Nome do arquivo sem extensão. */
  readonly ambiente: string;
  readonly pecas: readonly PecaDoPromob[];
  /** Custo do ambiente: o total do arquivo; sem ele, a soma das peças. */
  readonly custo: number;
  readonly somaDasPecas: number;
  readonly totalDoArquivo: number | null;
  /** Só para conferência; não é gravado. */
  readonly cliente: string;
  readonly avisos: readonly string[];
}

export const centavos = (v: number): number => Math.round(v * 100) / 100;

/** Entende "450.00", "4000,98", "1.180,00" e "R$ 29.720,41". */
export function numero(texto: string): number {
  const limpo = texto.replace(/R\$/g, '').replace(/\s/g, '');
  const normal = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo;
  if (!/^-?\d+(\.\d+)?$/.test(normal)) return Number.NaN;
  return Number(normal);
}

/** O Promob grava em Windows-1252: tenta UTF-8 e, se aparecer "�", relê. */
export function decodificar(bytes: Uint8Array): string {
  const utf8 = new TextDecoder('utf-8').decode(bytes);
  return utf8.includes('�') ? new TextDecoder('windows-1252').decode(bytes) : utf8;
}

export function nomeSemExtensao(arquivo: string): string {
  return arquivo.replace(/^.*[/\\]/, '').replace(/\.(txt|pdf)$/i, '').trim();
}

const LINHA = /^(\d+)\s+(\d+)\s+(.*?)\s+(\S+x\S+x\S+)\s+([\d.,]+)\s*$/;
/** Medida longa empurra o preço e os dois grudam: "210.1455x117.2806x1893.00" = espessura 18, preço 93.00. */
const GRUDADA = /^(\d+)\s+(\d+)\s+(.*?)\s+([\d.]+x[\d.]+x\d{2})(\d+\.\d{2})\s*$/;

interface Colunas { readonly referencia: number; readonly descricao: number }

interface Bruta { readonly item: number; readonly quantidade: number; readonly dimensoes: string; readonly preco: number; readonly grudada: boolean }

function casar(linha: string): Bruta | null {
  const m = LINHA.exec(linha);
  if (m) return { item: Number(m[1]), quantidade: Number(m[2]), dimensoes: m[4] ?? '', preco: numero(m[5] ?? ''), grudada: false };
  const g = GRUDADA.exec(linha);
  if (g) return { item: Number(g[1]), quantidade: Number(g[2]), dimensoes: g[4] ?? '', preco: numero(g[5] ?? ''), grudada: true };
  return null;
}

function pecaDaLinha(linha: string, c: Colunas): { peca: PecaDoPromob; grudada: boolean } | null {
  const b = casar(linha);
  if (!b || !Number.isFinite(b.preco)) return null;
  const fimDoMeio = linha.lastIndexOf(b.dimensoes);
  const avulso = /^0x0x0$/.test(b.dimensoes);
  const referencia = avulso ? '' : linha.slice(c.referencia, c.descricao).trim();
  const descricao = linha.slice(c.descricao, fimDoMeio).trim();
  return { peca: { item: b.item, quantidade: b.quantidade, referencia, descricao, dimensoes: b.dimensoes, preco: centavos(b.preco), secao: null, avulso }, grudada: b.grudada };
}

function colunasDoCabecalho(linhas: readonly string[]): Colunas | null {
  const cab = linhas.find((l) => /^Item\s+Quant\s+Referencia/i.test(l));
  if (!cab) return null;
  const referencia = cab.search(/Referencia/i);
  const descricao = cab.search(/Descricao/i);
  return descricao > referencia ? { referencia, descricao } : null;
}

/** Soma, total e aviso de conferência: comum ao .txt e ao PDF. */
export interface Lido {
  readonly ambiente: string;
  readonly pecas: readonly PecaDoPromob[];
  readonly total: number | null;
  readonly cliente: string;
  readonly avisos: readonly string[];
}

export function fechar({ ambiente, pecas, total, cliente, avisos }: Lido): LeituraDoPromob {
  const soma = centavos(pecas.reduce((s, p) => s + p.preco, 0));
  const lista = [...avisos];
  if (pecas.length === 0) lista.push('Nenhuma peça encontrada no arquivo.');
  if (total !== null && Math.abs(total - soma) > 0.009) lista.push(`A soma das peças (${soma.toFixed(2)}) não bate com o total do arquivo (${total.toFixed(2)}). Vale o total do arquivo.`);
  return { ambiente, pecas, custo: total ?? soma, somaDasPecas: soma, totalDoArquivo: total, cliente, avisos: lista };
}

/** Lê o .txt de colunas fixas que o Promob exporta. */
export function lerTxtDoPromob(texto: string, arquivo: string): LeituraDoPromob {
  const linhas = texto.split(/\r?\n/);
  if (linhas.length > MAX_LINHAS) throw new RangeError(`${arquivo}: arquivo grande demais.`);
  const ambiente = nomeSemExtensao(arquivo);
  const colunas = colunasDoCabecalho(linhas);
  if (!colunas) return fechar({ ambiente, pecas: [], total: null, cliente: '', avisos: ['Não achei a tabela de peças (linha "Item Quant Referencia"). O arquivo pode estar corrompido.'] });
  const pecas: PecaDoPromob[] = [];
  const avisos: string[] = [];
  let total: number | null = null;
  let cliente = '';
  linhas.forEach((bruta, i) => {
    const linha = bruta.replace(/\s+$/, '');
    if (/^Total:/i.test(linha)) { const t = numero(linha.slice(6)); total = Number.isFinite(t) ? centavos(t) : null; return; }
    if (/^Cliente:/i.test(linha)) { cliente = linha.slice(8).trim(); return; }
    if (!/^\d/.test(linha) || pecas.length >= MAX_PECAS) return;
    const lida = pecaDaLinha(linha, colunas);
    if (!lida) { avisos.push(`Linha ${i + 1} não foi lida: ${linha.slice(0, 80)}`); return; }
    if (lida.grudada) avisos.push(`Linha ${i + 1}: medida e preço vieram grudados; separei como ${lida.peca.dimensoes} e ${lida.peca.preco.toFixed(2)}.`);
    pecas.push(lida.peca);
  });
  return fechar({ ambiente, pecas, total, cliente, avisos });
}
