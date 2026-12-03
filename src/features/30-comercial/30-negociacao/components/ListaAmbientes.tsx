/**
 * DMC:    FTT-30-30-20-400A
 * Título: Comercial › Negociação › Ambientes (importação do PROMOB) e itens soltos lançados à mão
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { AlertTriangle, Pencil, Plus, Trash2 } from 'lucide-react';
import { Botao, Painel } from '@/components/ui';
import { brl } from '@/lib/formato';
import type { Ambiente, Negocio } from '../../00-base/schemas';
import { alternarAmbiente, trocarAmbientes } from '../../00-base/acoes-negocio';
import { novoId } from '../../00-base/store';
import { EditarAmbiente } from './EditarAmbiente';
import { AreaSoltar, BotoesImportar, useImportacao } from '../../90-promob/components/ImportarPromob';
import { rotuloVersao } from '../../00-base/logic';

const CAMPO = 'h-10 w-full clay-campo rounded-xl px-3 text-sm';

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
  const [custo, setCusto] = useState('');
  const [erro, setErro] = useState('');
  const quantidade = Math.round(Number(qtd));
  const unitario = Number(custo.replace(',', '.'));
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
    setNome(''); setQtd('1'); setCusto(''); setErro('');
  }
  const venda = quantidade >= 1 && unitario > 0 ? quantidade * unitario * markup : 0;
  return (
    <form onSubmit={adicionar} noValidate className="mt-3 flex flex-col gap-2 rounded-2xl bg-fundo p-3">
      <p className="text-xs font-semibold tracking-wide text-primaria uppercase">Lançar item</p>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_5rem_8rem]">
        <input aria-label="Produto" placeholder="Produto (ex.: Mesa de jantar Lume 2,20 m)" value={nome} onChange={(e) => setNome(e.currentTarget.value)} className={CAMPO} />
        <input aria-label="Quantidade" type="number" min={1} max={999} value={qtd} onChange={(e) => setQtd(e.currentTarget.value)} className={`${CAMPO} tabular-nums`} />
        <input aria-label="Custo unitário em reais" inputMode="decimal" placeholder="Custo unit." value={custo} onChange={(e) => setCusto(e.currentTarget.value)} className={`${CAMPO} tabular-nums`} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-texto-suave">{venda > 0 ? <>Venda pelo markup: <strong className="text-texto tabular-nums">{brl(venda)}</strong></> : 'A venda é o custo × markup dos Parâmetros.'}</p>
        <Botao type="submit" className="h-9"><Plus size={15} aria-hidden /> Adicionar</Botao>
      </div>
      {erro ? <p role="alert" className="text-xs text-erro">{erro}</p> : null}
    </form>
  );
}

function Descricao({ a }: { readonly a: Ambiente }) {
  const partes = [a.cor, a.puxador, a.ferragem, a.observacao].map((s) => s.trim()).filter((s) => s !== '' && s !== '-');
  if (partes.length === 0) return <p className="text-xs text-alerta">Sem descrição</p>;
  return <p className="text-xs break-words text-texto-suave">{partes.join(' · ')}</p>;
}

interface PropsLinha {
  readonly a: Ambiente;
  readonly negocio: Negocio;
  readonly markup: number;
  readonly travada: boolean;
  readonly removivel: boolean;
  readonly remover: (id: string) => void;
}

function LinhaAmbiente({ a, negocio, markup, travada, removivel, remover, autor }: PropsLinha & { readonly autor: string }) {
  const [editando, setEditando] = useState(false);
  return (
    <li className={`py-2.5 ${a.ativo ? '' : 'opacity-50'}`}>
      <div className="flex items-start gap-3">
        <input type="checkbox" checked={a.ativo} disabled={travada} onChange={() => alternarAmbiente(negocio.id, a.id)} aria-label={`Incluir ${a.nome}`} className="mt-0.5 h-4 w-4 shrink-0 accent-primaria" />
        <div className="min-w-0 flex-1">
          <p className={`flex items-center gap-1 text-sm font-medium ${a.ativo ? '' : 'line-through'}`}>
            <span className="min-w-0 break-words">{a.nome}</span>
            {travada || editando ? null : <button type="button" onClick={() => setEditando(true)} aria-label={`Revisar os textos de ${a.nome}`} className="shrink-0 rounded-full p-1 text-texto-suave hover:bg-fundo hover:text-primaria"><Pencil size={13} aria-hidden /></button>}
          </p>
          {editando ? null : <Descricao a={a} />}
        </div>
        <span className={`shrink-0 text-sm tabular-nums ${a.custoFabrica <= 0 ? 'font-semibold text-erro' : ''}`}>{brl(a.custoFabrica * markup)}</span>
        {removivel ? (
          <button type="button" onClick={() => remover(a.id)} aria-label={`Remover ${a.nome}`} className="-my-1 shrink-0 rounded-full p-1.5 text-texto-suave hover:bg-erro/10 hover:text-erro"><Trash2 size={15} aria-hidden /></button>
        ) : null}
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

export function ListaAmbientes({ negocio, autor, markup, travada }: Props) {
  const soltos = negocio.tipo === 'soltos';
  const aviso = soltos ? '' : problemasDaImportacao(negocio.ambientes.filter((a) => a.ativo));
  const imp = useImportacao(negocio, autor);
  const titulo = soltos ? 'Itens' : `Ambientes${negocio.versaoProjeto > 0 ? ` · ${rotuloVersao(negocio.versaoProjeto)}` : ''}`;
  const vazio = soltos ? 'Lance os itens abaixo ou importe do Promob.' : 'Solte aqui os arquivos exportados do Promob (.txt ou PDF, um por ambiente) ou use o botão "Arquivos do Promob".';
  const remover = (id: string) => trocarAmbientes(negocio.id, negocio.ambientes.filter((a) => a.id !== id), autor, 'manual');
  return (
    <Painel titulo={titulo} acao={travada ? null : <BotoesImportar imp={imp} />}>
      <AreaSoltar imp={imp} ativa={!travada}>
      {negocio.ambientes.length === 0 ? <p className="rounded-2xl border border-dashed border-borda p-6 text-center text-sm text-texto-suave">{vazio}</p> : null}
      {aviso ? <p role="alert" className="mb-2 flex gap-2 rounded-xl bg-alerta/10 p-2.5 text-xs text-alerta"><AlertTriangle size={15} aria-hidden className="mt-px shrink-0" />{aviso}</p> : null}
      <ul className="divide-y divide-borda">
        {negocio.ambientes.map((a) => <LinhaAmbiente key={a.id} a={a} {...{ negocio, markup, travada, autor }} removivel={soltos && !travada} remover={remover} />)}
      </ul>
      </AreaSoltar>
      {soltos && !travada ? <NovoItemSolto negocio={negocio} autor={autor} markup={markup} /> : null}
    </Painel>
  );
}
