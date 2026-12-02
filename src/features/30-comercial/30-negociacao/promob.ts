/**
 * DMC:    FTT-30-30-10-200A
 * Título: Comercial › Negociação › Leitura da pasta do PROMOB
 * BREX:   FTT-00-00-00-022A
 */
import type { Ambiente } from '../00-base/schemas';

export const MAX_LINHAS_ARQUIVO = 50_000;
export const MAX_AMBIENTES = 60;

/** Lê "Total: 20697,36" do arquivo de dados; sem ele, soma a última coluna dos itens. */
export function custoDoArquivoDados(texto: string): number {
  const linhas = texto.split(/\r?\n/);
  if (linhas.length > MAX_LINHAS_ARQUIVO) throw new RangeError('Arquivo de dados grande demais.');
  let soma = 0;
  for (const bruta of linhas) {
    const linha = bruta.trim();
    if (linha.startsWith('Total:')) {
      const valor = Number(linha.slice(6).trim().replace(/\./g, '').replace(',', '.'));
      if (Number.isFinite(valor) && valor > 0) return Math.round(valor * 100) / 100;
    } else if (/^\d+\s+\d+/.test(linha)) {
      const ultimo = Number(linha.split(/\s+/).at(-1)?.replace(',', '.'));
      if (Number.isFinite(ultimo)) soma += ultimo;
    }
  }
  return Math.round(soma * 100) / 100;
}

export interface Detalhes {
  readonly cliente: string;
  readonly endereco: string;
  readonly projetista: string;
  readonly vendedora: string;
  readonly arquiteto: string;
}

/** detalhes.txt: cliente, endereço, projetista, vendedora e arquiteto, uma por linha. */
export function lerDetalhes(texto: string): Detalhes {
  const l = texto.split(/\r?\n/).map((s) => s.trim());
  return { cliente: l[0] ?? '', endereco: l[1] ?? '', projetista: l[2] ?? '', vendedora: l[3] ?? '', arquiteto: l[4] ?? '' };
}

export interface ArquivoAmbiente {
  readonly nomeArquivo: string;
  readonly dados: string;
  readonly descricao: string;
}

export function montarAmbiente(arq: ArquivoAmbiente, indice: number): Ambiente {
  const nome = arq.nomeArquivo.replace(/\.txt$/i, '');
  const ordem = Number(/^(\d+)/.exec(nome)?.[1] ?? indice + 1);
  const d = arq.descricao.split(/\r?\n/).map((s) => s.trim());
  return {
    id: `amb-${indice + 1}`,
    ordem,
    nome,
    custoFabrica: custoDoArquivoDados(arq.dados),
    cor: d[0] ?? '',
    puxador: d[1] ?? '',
    ferragem: d[2] ?? '',
    observacao: d.slice(3).join(' ').trim(),
    ativo: true,
  };
}

export function montarAmbientes(arquivos: readonly ArquivoAmbiente[]): Ambiente[] {
  if (arquivos.length === 0) throw new RangeError('Nenhum arquivo .txt na subpasta "dados".');
  if (arquivos.length > MAX_AMBIENTES) throw new RangeError(`Mais de ${MAX_AMBIENTES} ambientes na pasta.`);
  return arquivos.map(montarAmbiente).sort((a, b) => a.ordem - b.ordem);
}

/** Separa os arquivos escolhidos (input com pasta) nas subpastas dados, descrição e detalhes. */
export async function lerPastaPromob(arquivos: readonly File[]): Promise<{ detalhes: Detalhes | null; ambientes: Ambiente[] }> {
  const dados: File[] = [];
  const descricoes = new Map<string, File>();
  let detalhes: Detalhes | null = null;
  for (const f of arquivos.slice(0, 500)) {
    const caminho = f.webkitRelativePath.toLowerCase();
    if (!caminho.endsWith('.txt')) continue;
    if (caminho.includes('/detalhes/')) detalhes = lerDetalhes(await f.text());
    else if (caminho.includes('/dados/')) dados.push(f);
    else if (caminho.includes('/descrição/') || caminho.includes('/descricao/')) descricoes.set(f.name.toLowerCase(), f);
  }
  const lidos = await Promise.all(
    dados.map(async (f) => ({
      nomeArquivo: f.name,
      dados: await f.text(),
      descricao: (await descricoes.get(f.name.toLowerCase())?.text()) ?? '',
    })),
  );
  return { detalhes, ambientes: montarAmbientes(lidos) };
}
