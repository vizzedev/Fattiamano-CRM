/**
 * DMC:    FTT-30-30-20-400A
 * Título: Comercial › Negociação › Ambientes (importação do PROMOB, ordem e itens soltos lançados à mão)
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type DragEvent, type FormEvent } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Eye, EyeOff, GripVertical, Pencil, Plus, Trash2 } from 'lucide-react';
import { Botao, CampoMoeda, Painel } from '@/components/ui';
import { brl } from '@/lib/formato';
import type { Ambiente, Negocio } from '../../00-base/schemas';
import { alternarAmbiente, moverAmbiente, trocarAmbientes } from '../../00-base/acoes-negocio';
import { novoId } from '../../00-base/store';
import { EditarAmbiente } from './EditarAmbiente';
import { AreaSoltar, BotoesImportar, useImportacao } from '../../90-promob/components/ImportarPromob';
import { renumerarNomes } from '../../90-promob/importar';
import { rotuloVersao } from '../../00-base/logic';

const CAMPO = 'h-10 w-full clay-campo rounded-xl px-3 text-sm';
const CHAVE_RESUMO = 'ftt-mesa-sem-descricoes';

/** Lembra, neste navegador, se a pessoa prefere a lista só com os nomes dos ambientes. */
function useResumo(): readonly [boolean, () => void] {
  const [resumido, setResumido] = useState(() => {
    try { return localStorage.getItem(CHAVE_RESUMO) === 'sim'; } catch { return false; }
  });
  const alternar = () => setResumido((r) => {
    try { localStorage.setItem(CHAVE_RESUMO, r ? 'nao' : 'sim'); } catch { /* sem armazenamento: vale só nesta tela */ }
    return !r;
  });
  return [resumido, alternar];
}

function BotaoResumo({ resumido, alternar }: { readonly resumido: boolean; readonly alternar: () => void }) {
  const Icone = resumido ? EyeOff : Eye;
  return (
    <button type="button" onClick={alternar} aria-pressed={resumido} aria-label={resumido ? 'Mostrar as descrições dos ambientes' : 'Esconder as descrições dos ambientes'}
      title={resumido ? 'Mostrar descrições' : 'Só os nomes'} className="shrink-0 rounded-full p-1.5 text-texto-suave transition hover:bg-fundo hover:text-primaria">
      <Icone size={15} aria-hidden />
    </button>
  );
}

/** Ambientes que vieram sem valor ou sem descrição: costuma ser arquivo do PROMOB ilegível. */
function problemasDaImportacao(ambientes: readonly Ambiente[]): string {
  const zerados = ambientes.filter((a) => a.custoFabrica <= 0).map((a) => a.nome);
  const semDescricao = ambientes.filter((a) => a.custoFabrica > 0 && !a.cor && !a.puxador && !a.ferragem).map((a) => a.nome);
  const partes = [
    zerados.length > 0 ? `${zerados.length === 1 ? 'veio sem valor' : 'vieram sem valor'}: ${zerados.join(', ')}` : '',
    semDescricao.length > 0 ? `sem descrição: ${semDescricao.join(', ')}` : '',
  ].filter(Boolean);
  return partes.length > 0 ? `Confira o PROMOB, ${partes.join('; ')}. Esses arquivos podem estar corrompidos; desmarque o ambiente ou importe de novo.` : '';
}

/** Lançamento manual de um item solto: produto, quantidade e custo unitário (a venda sai pelo markup). */
function NovoItemSolto({ negocio, autor, markup }: { readonly negocio: Negocio; readonly autor: string; readonly markup: number }) {
  const [nome, setNome] = useState('');
  const [qtd, setQtd] = useState('1');
  const [unitario, setUnitario] = useState(Number.NaN);
  const [erro, setErro] = useState('');
  const quantidade = Math.round(Number(qtd));
  function adicionar(e: FormEvent) {
    e.preventDefault();
    if (nome.trim().length < 2) { setErro('Escreva o nome do produto.'); return; }
    if (!(quantidade >= 1 && quantidade <= 999)) { setErro('A quantidade vai de 1 a 999.'); return; }
    if (!(unitario > 0)) { setErro('Informe o custo unitário (valor pago ao fornecedor).'); return; }
    const item: Ambiente = {
      id: novoId(), ordem: negocio.ambientes.length + 1, nome: nome.trim(), custoFabrica: Math.round(quantidade * unitario * 100) / 100,
      cor: '', puxador: '', ferragem: '', observacao: `${quantidade} × ${brl(unitario)} (custo unitário)`, ativo: true,
    };
    trocarAmbientes(negocio.id, [...negocio.ambientes, item], autor, 'manual');
    setNome(''); setQtd('1'); setUnitario(Number.NaN); setErro('');
  }
  const venda = quantidade >= 1 && unitario > 0 ? quantidade * unitario * markup : 0;
  return (
    <form onSubmit={adicionar} noValidate className="mt-3 flex flex-col gap-2 rounded-2xl bg-fundo p-3">
      <p className="text-xs font-semibold tracking-wide text-primaria uppercase">Lançar item</p>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_5rem_8rem]">
        <input aria-label="Produto" placeholder="Produto (ex.: Mesa de jantar Lume 2,20 m)" value={nome} onChange={(e) => setNome(e.currentTarget.value)} className={CAMPO} />
        <input aria-label="Quantidade" type="number" min={1} max={999} value={qtd} onChange={(e) => setQtd(e.currentTarget.value)} className={`${CAMPO} tabular-nums`} />
        <CampoMoeda aria-label="Custo unitário em reais" placeholder="Custo unit." valor={Number.isNaN(unitario) ? null : unitario} aoMudar={(v) => setUnitario(v)} className="h-10 text-sm" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-texto-suave">{venda > 0 ? <>Venda pelo markup: <strong className="text-texto tabular-nums">{brl(venda)}</strong></> : 'A venda é o custo × markup dos Parâmetros.'}</p>
        <Botao type="submit" className="h-9"><Plus size={15} aria-hidden /> Adicionar</Botao>
      </div>
      {erro ? <p role="alert" className="text-xs text-erro">{erro}</p> : null}
    </form>
  );
}

/** Arrastar e soltar (computador): guarda de onde saiu e onde vai cair, para desenhar a marca. */
interface Arraste { readonly id: string; readonly de: number }
interface Arrastavel {
  readonly draggable: true;
  readonly onDragStart: (e: DragEvent) => void;
  readonly onDragOver: (e: DragEvent) => void;
  readonly onDrop: (e: DragEvent) => void;
  readonly onDragEnd: () => void;
}

function useArrastar(mover: (id: string, para: number) => void) {
  const [arraste, setArraste] = useState<Arraste | null>(null);
  const [alvo, setAlvo] = useState<number | null>(null);
  const soltar = () => { setArraste(null); setAlvo(null); };
  const propsDe = (id: string, i: number): Arrastavel => ({
    draggable: true,
    onDragStart: (e) => { e.dataTransfer.setData('text/plain', id); setArraste({ id, de: i }); },
    onDragOver: (e) => { if (arraste === null) return; e.preventDefault(); if (alvo !== i) setAlvo(i); },
    onDrop: (e) => { e.preventDefault(); if (arraste !== null) mover(arraste.id, i); soltar(); },
    onDragEnd: soltar,
  });
  /** Linha acima ou abaixo do ambiente onde o arrastado vai cair. */
  const marca = (i: number): string => {
    if (arraste === null || alvo !== i || arraste.de === i) return '';
    return arraste.de > i ? 'shadow-[inset_0_2px_0_var(--color-primaria)]' : 'shadow-[inset_0_-2px_0_var(--color-primaria)]';
  };
  return { arrastando: arraste?.id ?? null, propsDe, marca };
}

/** Lugar do ambiente na lista e como mudá-lo. */
interface Ordem { readonly i: number; readonly total: number; readonly mover: (id: string, para: number) => void }

function SetasOrdem({ a, ordem }: { readonly a: Ambiente; readonly ordem: Ordem | null }) {
  if (ordem === null) return null;
  const seta = 'flex h-5 w-6 items-center justify-center rounded-md text-texto-suave hover:bg-fundo hover:text-primaria disabled:opacity-25 disabled:hover:bg-transparent';
  return (
    <span className="-my-0.5 flex shrink-0 items-center">
      <GripVertical size={14} aria-hidden className="hidden cursor-grab text-texto-suave/60 sm:block" />
      <span className="flex flex-col">
        <button type="button" disabled={ordem.i === 0} onClick={() => ordem.mover(a.id, ordem.i - 1)} aria-label={`Subir ${a.nome}`} className={seta}><ChevronUp size={14} aria-hidden /></button>
        <button type="button" disabled={ordem.i === ordem.total - 1} onClick={() => ordem.mover(a.id, ordem.i + 1)} aria-label={`Descer ${a.nome}`} className={seta}><ChevronDown size={14} aria-hidden /></button>
      </span>
    </span>
  );
}

function Descricao({ a }: { readonly a: Ambiente }) {
  const partes = [a.cor, a.puxador, a.ferragem, a.observacao].map((s) => s.trim()).filter((s) => s !== '' && s !== '-');
  if (partes.length === 0) return <p className="text-xs text-alerta">Sem descrição</p>;
  return <p className="text-xs break-words text-texto-suave">{partes.join(' · ')}</p>;
}

function NomeAmbiente({ a, editar }: { readonly a: Ambiente; readonly editar: (() => void) | null }) {
  return (
    <p className={`flex items-center gap-1 text-sm font-medium ${a.ativo ? '' : 'line-through'}`}>
      <span className="min-w-0 break-words">{a.nome}</span>
      {editar ? <button type="button" onClick={editar} aria-label={`Revisar os textos de ${a.nome}`} className="shrink-0 rounded-full p-1 text-texto-suave hover:bg-fundo hover:text-primaria"><Pencil size={13} aria-hidden /></button> : null}
    </p>
  );
}

function ValorDaLinha({ a, markup, remover }: { readonly a: Ambiente; readonly markup: number; readonly remover: ((id: string) => void) | null }) {
  return (
    <>
      <span className={`shrink-0 text-sm tabular-nums ${a.custoFabrica <= 0 ? 'font-semibold text-erro' : ''}`}>{brl(a.custoFabrica * markup)}</span>
      {remover ? (
        <button type="button" onClick={() => remover(a.id)} aria-label={`Remover ${a.nome}`} className="-my-1 shrink-0 rounded-full p-1.5 text-texto-suave hover:bg-erro/10 hover:text-erro"><Trash2 size={15} aria-hidden /></button>
      ) : null}
    </>
  );
}

interface PropsLinha {
  readonly a: Ambiente;
  readonly negocio: Negocio;
  readonly markup: number;
  readonly travada: boolean;
  readonly removivel: boolean;
  readonly remover: (id: string) => void;
  /** Lista recolhida: só o nome de cada ambiente. */
  readonly resumido: boolean;
  /** Sem ordem (contrato emitido ou um ambiente só): sem setas nem arrastar. */
  readonly ordem: Ordem | null;
  readonly arrastavel: Arrastavel | null;
  readonly marca: string;
}

function LinhaAmbiente({ a, negocio, markup, travada, removivel, remover, autor, resumido, ordem, arrastavel, marca }: PropsLinha & { readonly autor: string }) {
  const [editando, setEditando] = useState(false);
  const arrastar = editando ? {} : arrastavel ?? {};
  return (
    <li {...arrastar} className={`py-2.5 ${a.ativo ? '' : 'opacity-50'} ${marca}`}>
      <div className="flex items-start gap-3">
        <SetasOrdem a={a} ordem={ordem} />
        <input type="checkbox" checked={a.ativo} disabled={travada} onChange={() => alternarAmbiente(negocio.id, a.id)} aria-label={`Incluir ${a.nome}`} className="mt-0.5 h-4 w-4 shrink-0 accent-primaria" />
        <div className="min-w-0 flex-1">
          <NomeAmbiente a={a} editar={travada || editando ? null : () => setEditando(true)} />
          {editando || resumido ? null : <Descricao a={a} />}
        </div>
        <ValorDaLinha a={a} markup={markup} remover={removivel ? remover : null} />
      </div>
      {editando ? <EditarAmbiente negocioId={negocio.id} a={a} autor={autor} fechar={() => setEditando(false)} /> : null}
    </li>
  );
}

interface Props {
  readonly negocio: Negocio;
  readonly autor: string;
  readonly markup: number;
  /** Contrato emitido: só leitura. */
  readonly travada: boolean;
}

/** Título do painel, texto da lista vazia e aviso de arquivos suspeitos. */
function textosDaLista(negocio: Negocio): { readonly titulo: string; readonly vazio: string; readonly aviso: string } {
  if (negocio.tipo === 'soltos') return { titulo: 'Itens', vazio: 'Lance os itens abaixo ou importe do Promob.', aviso: '' };
  return {
    titulo: `Ambientes${negocio.versaoProjeto > 0 ? ` · ${rotuloVersao(negocio.versaoProjeto)}` : ''}`,
    vazio: 'Solte aqui os arquivos exportados do Promob (.txt ou PDF, um por ambiente) ou use o botão "Arquivos do Promob". Ao mudar a ordem, os números dos nomes se arrumam sozinhos.',
    aviso: problemasDaImportacao(negocio.ambientes.filter((a) => a.ativo)),
  };
}

export function ListaAmbientes({ negocio, autor, markup, travada }: Props) {
  const soltos = negocio.tipo === 'soltos';
  const { titulo, vazio, aviso } = textosDaLista(negocio);
  const imp = useImportacao(negocio, autor);
  const remover = (id: string) => trocarAmbientes(negocio.id, renumerarNomes(negocio.ambientes.filter((a) => a.id !== id).map((a, i) => ({ ...a, ordem: i + 1 }))), autor, 'manual');
  const [resumido, alternar] = useResumo();
  const olho = negocio.ambientes.length > 0 ? <BotaoResumo resumido={resumido} alternar={alternar} /> : null;
  const mover = (id: string, para: number) => moverAmbiente(negocio.id, id, para);
  const { arrastando, propsDe, marca } = useArrastar(mover);
  const ordena = !travada && negocio.ambientes.length > 1;
  return (
    <Painel titulo={titulo} junto={olho} acao={travada ? null : <BotoesImportar imp={imp} />}>
      <AreaSoltar imp={imp} ativa={!travada}>
      {negocio.ambientes.length === 0 ? <p className="rounded-2xl border border-dashed border-borda p-6 text-center text-sm text-texto-suave">{vazio}</p> : null}
      {aviso ? <p role="alert" className="mb-2 flex gap-2 rounded-xl bg-alerta/10 p-2.5 text-xs text-alerta"><AlertTriangle size={15} aria-hidden className="mt-px shrink-0" />{aviso}</p> : null}
      <ul className={`divide-y divide-borda ${arrastando ? 'select-none' : ''}`}>
        {negocio.ambientes.map((a, i) => (
          <LinhaAmbiente key={a.id} a={a} {...{ negocio, markup, travada, autor, resumido }} removivel={soltos && !travada} remover={remover}
            ordem={ordena ? { i, total: negocio.ambientes.length, mover } : null} arrastavel={ordena ? propsDe(a.id, i) : null} marca={marca(i)} />
        ))}
      </ul>
      </AreaSoltar>
      {soltos && !travada ? <NovoItemSolto negocio={negocio} autor={autor} markup={markup} /> : null}
    </Painel>
  );
}
