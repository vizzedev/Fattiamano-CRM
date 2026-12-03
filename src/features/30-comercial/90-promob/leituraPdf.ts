/**
 * DMC:    FTT-30-90-00-210A
 * Título: Comercial › Promob › Leitura do PDF exportado (colunas pelo cabeçalho, linhas pelo número do item)
 * BREX:   FTT-00-00-00-022A
 *
 * Recebe os pedaços de texto com posição (vindos do pdfjs, em pdfjs.ts) e monta as peças.
 * Altura (y) cresce para cima, como no PDF.
 */
import { centavos, fechar, nomeSemExtensao, numero, type LeituraDoPromob, type PecaDoPromob } from './leitura';

export interface PedacoPdf {
  readonly pagina: number;
  readonly x: number;
  readonly y: number;
  readonly largura: number;
  readonly texto: string;
}

const COLUNAS = ['item', 'rep', 'qtd', 'peso', 'referencia', 'descricao', 'dimensoes', 'preco'] as const;
type Coluna = (typeof COLUNAS)[number];

/** Distância máxima, na altura, de um pedaço ao número do item (meia linha da tabela). */
const MESMA_LINHA = 9;
/** Faixa do cabeçalho: os nomes podem vir em duas linhas ("Preço" / "Final") ou um pouco acima. */
const FAIXA_CABECALHO = 8;

interface Cabecalho {
  readonly pagina: number;
  readonly y: number;
  /** Onde cada coluna começa: onde termina o nome da coluna anterior. */
  readonly inicios: readonly { readonly coluna: Coluna; readonly x: number }[];
  readonly secao: string | null;
}

interface Linha {
  readonly pagina: number;
  readonly y: number;
  readonly item: number;
  readonly cabecalho: Cabecalho;
  readonly pedacos: PedacoPdf[];
}

const normal = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const colunaDoNome = (s: string): Coluna | undefined => COLUNAS.find((c) => c === normal(s));

function secaoAcima(pedacos: readonly PedacoPdf[], pagina: number, y: number): string | null {
  const rotulos = pedacos.filter((p) => p.pagina === pagina && p.y > y && p.y - y < 40 && /^-(\s|$)/.test(p.texto.trim()));
  const perto = rotulos.sort((a, b) => a.y - b.y)[0];
  if (!perto) return null;
  const nome = perto.texto.trim().slice(1).trim();
  return nome === '' ? null : nome;
}

function cabecalhos(pedacos: readonly PedacoPdf[]): Cabecalho[] {
  return pedacos.filter((p) => colunaDoNome(p.texto) === 'item').map((ancora) => {
    const nomes = pedacos
      .filter((p) => p.pagina === ancora.pagina && Math.abs(p.y - ancora.y) <= FAIXA_CABECALHO && colunaDoNome(p.texto) !== undefined)
      .sort((a, b) => a.x - b.x);
    const inicios = nomes.map((p, i) => ({ coluna: colunaDoNome(p.texto) ?? 'item', x: i === 0 ? -Infinity : (nomes[i - 1]?.x ?? 0) + (nomes[i - 1]?.largura ?? 0) }));
    return { pagina: ancora.pagina, y: ancora.y, inicios, secao: secaoAcima(pedacos, ancora.pagina, ancora.y) };
  });
}

function colunaDe(c: Cabecalho, x: number): Coluna {
  let atual: Coluna = 'item';
  for (const i of c.inicios) if (x >= i.x - 1) atual = i.coluna;
  return atual;
}

function cabecalhoDe(lista: readonly Cabecalho[], p: PedacoPdf): Cabecalho | undefined {
  return lista.filter((c) => c.pagina === p.pagina && c.y > p.y + 3).sort((a, b) => a.y - b.y)[0];
}

const ehRodape = (t: string): boolean => /^(Razão social:|©Promob|Total final:|\|$|Endereço:|Telefone:)/i.test(t.trim());

/** Pedaços da tabela: abaixo de um cabeçalho e acima do rodapé da página. */
function daTabela(pedacos: readonly PedacoPdf[], lista: readonly Cabecalho[]): { pedaco: PedacoPdf; cabecalho: Cabecalho }[] {
  const rodape = new Map<number, number>();
  for (const p of pedacos) if (/^(Razão social:|©Promob)/i.test(p.texto.trim())) rodape.set(p.pagina, Math.max(rodape.get(p.pagina) ?? -Infinity, p.y));
  const foraDaTabela = (p: PedacoPdf): boolean => p.y <= (rodape.get(p.pagina) ?? -Infinity) + 4 || ehRodape(p.texto) || /^-(\s|$)/.test(p.texto.trim())
    || lista.some((h) => h.pagina === p.pagina && Math.abs(p.y - h.y) <= FAIXA_CABECALHO && !/\d/.test(p.texto));
  const saida: { pedaco: PedacoPdf; cabecalho: Cabecalho }[] = [];
  for (const p of pedacos) {
    const c = cabecalhoDe(lista, p);
    if (c && !foraDaTabela(p)) saida.push({ pedaco: p, cabecalho: c });
  }
  return saida;
}

function montarLinhas(tabela: readonly { pedaco: PedacoPdf; cabecalho: Cabecalho }[]): Linha[] {
  const linhas: Linha[] = [];
  for (const { pedaco, cabecalho } of tabela) {
    if (colunaDe(cabecalho, pedaco.x) === 'item' && /^\d+$/.test(pedaco.texto.trim())) {
      linhas.push({ pagina: pedaco.pagina, y: pedaco.y, item: Number(pedaco.texto.trim()), cabecalho, pedacos: [] });
    }
  }
  return linhas.sort((a, b) => a.pagina - b.pagina || b.y - a.y);
}

/** Cada pedaço vai para o item mais próximo na altura; o que sobra no alto da página continua o último item da anterior. */
function distribuir(linhas: Linha[], tabela: readonly { pedaco: PedacoPdf; cabecalho: Cabecalho }[]): void {
  for (const { pedaco } of tabela) {
    const daPagina = linhas.filter((l) => l.pagina === pedaco.pagina);
    const perto = [...daPagina].sort((a, b) => Math.abs(a.y - pedaco.y) - Math.abs(b.y - pedaco.y))[0];
    if (perto && Math.abs(perto.y - pedaco.y) <= MESMA_LINHA) { if (!(perto.y === pedaco.y && colunaDe(perto.cabecalho, pedaco.x) === 'item')) perto.pedacos.push(pedaco); continue; }
    const primeira = daPagina[0];
    const anterior = linhas.filter((l) => l.pagina < pedaco.pagina).at(-1);
    if (primeira && pedaco.y > primeira.y && anterior) anterior.pedacos.push(pedaco);
  }
}

function celula(l: Linha, coluna: Coluna): string {
  return l.pedacos
    .filter((p) => colunaDe(p.pagina === l.pagina ? l.cabecalho : l.cabecalho, p.x) === coluna)
    .sort((a, b) => a.pagina - b.pagina || b.y - a.y || a.x - b.x)
    .map((p) => p.texto.trim())
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pecaDaLinha(l: Linha): PecaDoPromob | string {
  const preco = numero(celula(l, 'preco'));
  if (!Number.isFinite(preco)) return `Item ${l.item} sem preço legível.`;
  const dimensoes = celula(l, 'dimensoes').replace(/\s/g, '').replace(/,/g, '.');
  const avulso = /^0x0x0$/.test(dimensoes);
  const qtd = numero(/^[\d.,]+/.exec(celula(l, 'qtd'))?.[0] ?? '1');
  return {
    item: l.item, quantidade: Number.isFinite(qtd) ? qtd : 1, referencia: avulso ? '' : celula(l, 'referencia'), descricao: celula(l, 'descricao'),
    dimensoes, preco: centavos(preco), secao: l.cabecalho.secao, avulso,
  };
}

function valorAoLado(pedacos: readonly PedacoPdf[], rotulo: RegExp): string {
  const r = pedacos.find((p) => rotulo.test(p.texto.trim()));
  if (!r) return '';
  const resto = r.texto.trim().replace(rotulo, '').trim();
  if (resto) return resto;
  const vizinhos = pedacos.filter((p) => p.pagina === r.pagina && Math.abs(p.y - r.y) <= 4 && p.x > r.x).sort((a, b) => a.x - b.x);
  const ate = vizinhos.findIndex((p) => /:$/.test(p.texto.trim()));
  return (ate < 0 ? vizinhos : vizinhos.slice(0, ate)).map((p) => p.texto.trim()).join(' ');
}

export function lerPdfDoPromob(pedacos: readonly PedacoPdf[], arquivo: string): LeituraDoPromob {
  const lista = cabecalhos(pedacos);
  const ambiente = nomeSemExtensao(arquivo);
  const cliente = valorAoLado(pedacos, /^Nome:/i);
  const t = numero(valorAoLado(pedacos, /^Total final:/i));
  const total = Number.isFinite(t) ? centavos(t) : null;
  if (lista.length === 0) return fechar({ ambiente, pecas: [], total, cliente, avisos: ['Não achei a tabela de peças no PDF. Ele saiu do Promob em "Orçamento"?'] });
  const tabela = daTabela(pedacos, lista);
  const linhas = montarLinhas(tabela);
  distribuir(linhas, tabela);
  const pecas: PecaDoPromob[] = [];
  const avisos: string[] = [];
  for (const l of linhas) { const r = pecaDaLinha(l); if (typeof r === 'string') avisos.push(r); else pecas.push(r); }
  return fechar({ ambiente, pecas, total, cliente, avisos });
}
