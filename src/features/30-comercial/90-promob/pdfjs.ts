/**
 * DMC:    FTT-30-90-00-220A
 * Título: Comercial › Promob › Extrai do PDF os pedaços de texto com posição (pdfjs, carregado só quando precisa)
 * BREX:   FTT-00-00-00-022A
 */
import type { PedacoPdf } from './leituraPdf';

const MAX_PAGINAS = 200;

interface ItemDeTexto { readonly str: string; readonly transform: readonly number[]; readonly width: number }

function ehItem(v: unknown): v is ItemDeTexto {
  return typeof v === 'object' && v !== null && 'str' in v && 'transform' in v && 'width' in v;
}

export async function pedacosDoPdf(bytes: Uint8Array): Promise<PedacoPdf[]> {
  const pdfjs = await import('pdfjs-dist');
  const trabalhador = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = trabalhador.default;
  const tarefa = pdfjs.getDocument({ data: bytes });
  const doc = await tarefa.promise;
  if (doc.numPages > MAX_PAGINAS) throw new RangeError(`PDF com mais de ${MAX_PAGINAS} páginas.`);
  const saida: PedacoPdf[] = [];
  for (let pagina = 1; pagina <= doc.numPages; pagina++) {
    const conteudo = await (await doc.getPage(pagina)).getTextContent();
    for (const bruto of conteudo.items) {
      const item: unknown = bruto;
      if (!ehItem(item) || item.str.trim() === '') continue;
      saida.push({ pagina, x: item.transform[4] ?? 0, y: item.transform[5] ?? 0, largura: item.width, texto: item.str });
    }
  }
  await tarefa.destroy();
  return saida;
}
