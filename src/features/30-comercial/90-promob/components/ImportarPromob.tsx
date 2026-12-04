/**
 * DMC:    FTT-30-90-00-400A
 * Título: Comercial › Promob › Soltar os arquivos do Promob (.txt e PDF, um por ambiente) e o resumo da leitura
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type DragEvent, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, FileUp, FolderUp, Loader2, X } from 'lucide-react';
import { trocarAmbientes } from '../../00-base/acoes-negocio';
import type { Negocio } from '../../00-base/schemas';
import { novoId } from '../../00-base/store';
import { lerPastaPromob } from '../../30-negociacao/promob';
import { CORES_DE_PARTIDA, type CorDePlanejados } from '../cores';
import { useComercial } from '../../00-base/store';
import { importarLeituras, MAX_AMBIENTES } from '../importar';
import { decodificar, lerTxtDoPromob, type LeituraDoPromob } from '../leitura';
import { lerPdfDoPromob } from '../leituraPdf';
import { sugerirTextos } from '../sugestoes';

const MAX_BYTES = 25 * 1024 * 1024;
const PASTA = { webkitdirectory: '', directory: '' };
const BOTAO = 'flex h-8 cursor-pointer items-center gap-1.5 rounded-2xl border border-borda/70 px-3 text-sm font-medium whitespace-nowrap hover:bg-fundo';

async function lerArquivo(f: File): Promise<LeituraDoPromob> {
  if (f.size > MAX_BYTES) throw new RangeError(`${f.name}: arquivo maior que 25 MB.`);
  const bytes = new Uint8Array(await f.arrayBuffer());
  if (/\.pdf$/i.test(f.name)) {
    const { pedacosDoPdf } = await import('../pdfjs');
    return lerPdfDoPromob(await pedacosDoPdf(bytes), f.name);
  }
  return lerTxtDoPromob(decodificar(bytes), f.name);
}

export interface Resumo {
  readonly leituras: readonly LeituraDoPromob[];
  readonly novos: readonly string[];
  readonly substituidos: readonly string[];
  readonly catalogo: readonly CorDePlanejados[];
}

/** Lê os arquivos soltos e junta ao negócio. Devolve o resumo para a tela. */
export async function importarArquivos(negocio: Negocio, arquivos: readonly File[], autor: string, catalogo: readonly CorDePlanejados[]): Promise<Resumo> {
  const validos = arquivos.filter((f) => /\.(txt|pdf)$/i.test(f.name));
  if (validos.length === 0) throw new RangeError('Solte arquivos .txt ou .pdf exportados do Promob (um por ambiente).');
  if (validos.length > MAX_AMBIENTES) throw new RangeError(`No máximo ${MAX_AMBIENTES} arquivos de uma vez.`);
  const leituras: LeituraDoPromob[] = [];
  for (const f of validos) leituras.push(await lerArquivo(f));
  const r = importarLeituras(negocio.ambientes, leituras, { catalogo, novoId });
  if (r.novos.length + r.substituidos.length > 0) trocarAmbientes(negocio.id, r.ambientes, autor);
  return { leituras, novos: r.novos, substituidos: r.substituidos, catalogo };
}

function LinhaResumo({ l, catalogo }: { readonly l: LeituraDoPromob; readonly catalogo: readonly CorDePlanejados[] }) {
  const semCadastro = sugerirTextos(l.pecas, catalogo).semCadastro;
  const avisos = [...l.avisos.slice(0, 4), ...(l.avisos.length > 4 ? [`e mais ${l.avisos.length - 4} avisos.`] : []), ...(semCadastro.length ? [`Códigos de cor sem cadastro: ${semCadastro.join(', ')}.`] : [])];
  const ok = l.pecas.length > 0 && l.avisos.length === 0;
  return (
    <li className="py-2">
      <p className="flex items-center gap-1.5 text-sm font-medium">
        {ok ? <CheckCircle2 size={14} aria-hidden className="shrink-0 text-sucesso" /> : <AlertTriangle size={14} aria-hidden className="shrink-0 text-alerta" />}
        <span className="min-w-0 break-words">{l.ambiente}</span>
        <span className="ml-auto shrink-0 text-xs font-normal text-texto-suave">{l.pecas.length} peças{l.totalDoArquivo !== null ? ' · total conferido' : ''}</span>
      </p>
      {avisos.length > 0 ? <ul className="mt-1 list-disc pl-6 text-xs break-words text-texto-suave">{avisos.map((a) => <li key={a}>{a}</li>)}</ul> : null}
    </li>
  );
}

export function PainelResumo({ resumo, fechar }: { readonly resumo: Resumo; readonly fechar: () => void }) {
  const partes = [resumo.novos.length ? `${resumo.novos.length} ${resumo.novos.length === 1 ? 'ambiente entrou' : 'ambientes entraram'}` : '', resumo.substituidos.length ? `${resumo.substituidos.length} ${resumo.substituidos.length === 1 ? 'foi substituído' : 'foram substituídos'}` : ''].filter(Boolean);
  return (
    <div role="status" className="mb-3 rounded-2xl bg-fundo p-3">
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 text-sm font-semibold">{partes.length ? `${partes.join(' e ')}.` : 'Nenhum ambiente entrou.'} <span className="font-normal text-texto-suave">Os textos que já estavam escritos ficaram; os vazios receberam a sugestão tirada das peças.</span></p>
        <button type="button" onClick={fechar} aria-label="Fechar o resumo" className="-m-1 rounded-full p-1.5 text-texto-suave hover:bg-superficie hover:text-texto"><X size={14} aria-hidden /></button>
      </div>
      <ul className="mt-1 divide-y divide-borda">{resumo.leituras.map((l, i) => <LinhaResumo key={`${l.ambiente}-${i}`} l={l} catalogo={resumo.catalogo} />)}</ul>
    </div>
  );
}

interface Estado {
  readonly lendo: boolean;
  readonly erro: string;
  readonly resumo: Resumo | null;
}

/** Estado e ações da importação, usados pelos botões e pela área de soltar. */
export function useImportacao(negocio: Negocio, autor: string) {
  const [estado, setEstado] = useState<Estado>({ lendo: false, erro: '', resumo: null });
  const catalogo = useComercial().config.cores ?? CORES_DE_PARTIDA;
  async function arquivos(lista: readonly File[]) {
    setEstado({ lendo: true, erro: '', resumo: null });
    try { setEstado({ lendo: false, erro: '', resumo: await importarArquivos(negocio, lista, autor, catalogo) }); }
    catch (falha) { setEstado({ lendo: false, erro: falha instanceof Error ? falha.message : 'Não foi possível ler os arquivos.', resumo: null }); }
  }
  async function pasta(lista: readonly File[]) {
    setEstado({ lendo: true, erro: '', resumo: null });
    try {
      const r = await lerPastaPromob(lista, catalogo);
      if (r.ambientes.length === 0) throw new RangeError('Nenhum ambiente encontrado. Escolha a pasta que tem as subpastas dados, descrição e detalhes.');
      trocarAmbientes(negocio.id, r.ambientes, autor);
      setEstado({ lendo: false, erro: '', resumo: null });
    } catch (falha) { setEstado({ lendo: false, erro: falha instanceof Error ? falha.message : 'Não foi possível ler a pasta.', resumo: null }); }
  }
  return { ...estado, arquivos, pasta, fechar: () => setEstado({ lendo: false, erro: '', resumo: null }) };
}

type Importacao = ReturnType<typeof useImportacao>;

/** Pega os arquivos e limpa o campo, para o mesmo arquivo poder ser escolhido de novo. */
function arquivosDoCampo(campo: HTMLInputElement): File[] {
  const lista = [...(campo.files ?? [])];
  const alvo = campo;
  alvo.value = '';
  return lista;
}

export function BotoesImportar({ imp }: { readonly imp: Importacao }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {imp.lendo ? <span className="flex items-center gap-1.5 text-xs text-texto-suave"><Loader2 size={14} aria-hidden className="animate-spin" /> Lendo…</span> : null}
      <label className={BOTAO} title="Um arquivo por ambiente, .txt ou PDF, como sai do Promob">
        <FileUp size={15} aria-hidden /> Arquivos do Promob
        <input type="file" multiple accept=".txt,.pdf,text/plain,application/pdf" className="sr-only" disabled={imp.lendo} onChange={(e) => void imp.arquivos(arquivosDoCampo(e.currentTarget))} />
      </label>
      <label className={BOTAO} title="Pasta da planilha antiga, com as subpastas dados, descrição e detalhes">
        <FolderUp size={15} aria-hidden /> Pasta
        <input type="file" multiple className="sr-only" disabled={imp.lendo} {...PASTA} onChange={(e) => void imp.pasta(arquivosDoCampo(e.currentTarget))} />
      </label>
    </div>
  );
}

/** Área que aceita soltar os arquivos; destaca enquanto a pessoa arrasta por cima. */
/** Só arquivos vindos do computador; arrastar um ambiente para mudar a ordem não é importação. */
const comArquivos = (e: DragEvent): boolean => e.dataTransfer.types.includes('Files');

export function AreaSoltar({ imp, ativa, children }: { readonly imp: Importacao; readonly ativa: boolean; readonly children: ReactNode }) {
  const [porCima, setPorCima] = useState(false);
  if (!ativa) return <>{children}</>;
  const soltar = (e: DragEvent) => { if (!comArquivos(e)) return; e.preventDefault(); setPorCima(false); void imp.arquivos([...e.dataTransfer.files]); };
  return (
    <div onDragOver={(e) => { if (!comArquivos(e)) return; e.preventDefault(); setPorCima(true); }} onDragLeave={() => setPorCima(false)} onDrop={soltar}
      className={`rounded-2xl transition ${porCima ? 'bg-primaria-suave outline-2 outline-primaria outline-dashed' : ''}`}>
      {imp.erro ? <p role="alert" className="mb-2 rounded-xl bg-erro/10 p-2.5 text-xs text-erro">{imp.erro}</p> : null}
      {imp.resumo ? <PainelResumo resumo={imp.resumo} fechar={imp.fechar} /> : null}
      {children}
    </div>
  );
}
