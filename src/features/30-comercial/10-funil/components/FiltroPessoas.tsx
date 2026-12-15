/**
 * DMC:    FTT-30-10-76-400A
 * Título: Comercial › Funil › Busca do funil: "Todos" ou pessoas e clientes escolhidos pelo nome
 * BREX:   FTT-00-00-00-022A
 *
 * Duas formas: "Todos", ou a lupa, que abre um campo de busca (fechado por padrão). Digitando, a lista
 * mostra os clientes e as pessoas da equipe que combinam; cada escolha vira uma etiqueta (cliente com o
 * ícone de pessoa) e o funil mostra os negócios de qualquer pessoa escolhida e de qualquer cliente
 * escolhido. Teclado: ↑ ↓ andam na lista, Enter escolhe, Backspace no campo vazio tira a última, Esc fecha.
 * Vendedor e projetista não escolhem pessoa: veem uma etiqueta travada com os próprios negócios, mas
 * buscam cliente do mesmo jeito.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Check, ChevronDown, Lock, Search, UserRound, X } from 'lucide-react';

interface Props {
  readonly escolhidas: readonly string[];
  readonly mudar: (pessoas: readonly string[]) => void;
  readonly pessoas: readonly string[];
  readonly travado: boolean;
  readonly rotuloTravado?: string;
  /** Nomes dos clientes do funil, para a busca achar pelo nome. */
  readonly clientes?: readonly string[];
  readonly clientesEscolhidos?: readonly string[];
  readonly mudarClientes?: (clientes: readonly string[]) => void;
  /** "Todos": tira pessoas e clientes de uma vez (duas mudanças seguidas no endereço se atropelam). */
  readonly limpar?: () => void;
  /** Vendedores do funil: a gestão marca um ou mais de uma vez, sem digitar. */
  readonly vendedores?: readonly string[];
  /** Vendedor que vê o funil todo: os próprios nomes, para o atalho "Só os meus". */
  readonly meus?: readonly string[];
}

type Tipo = 'pessoa' | 'cliente';
interface Opcao {
  readonly tipo: Tipo;
  readonly nome: string;
}

/** Clientes só aparecem depois de digitar, e no máximo estes, para a lista não virar a carteira inteira. */
const MAX_CLIENTES = 8;

const SEGMENTO = 'flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm whitespace-nowrap transition-colors duration-200';
const MARCADO = 'bg-[var(--clay-neutro-forte)] font-medium text-texto shadow-[inset_0_2px_3px_rgb(255_255_255/0.6),0_4px_10px_-4px_rgb(56_61_75/0.3)]';
const sem = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Fecha a busca ao clicar fora dela. */
function useFora(aberta: boolean, fechar: () => void) {
  const caixa = useRef<HTMLDivElement>(null);
  const atual = useRef(fechar);
  useEffect(() => { atual.current = fechar; });
  useEffect(() => {
    if (!aberta) return undefined;
    const fora = (e: PointerEvent) => { if (e.target instanceof Node && !caixa.current?.contains(e.target)) atual.current(); };
    document.addEventListener('pointerdown', fora, true);
    return () => document.removeEventListener('pointerdown', fora, true);
  }, [aberta]);
  return caixa;
}

function Etiqueta({ nome, cliente = false, tirar }: { readonly nome: string; readonly cliente?: boolean; readonly tirar: () => void }) {
  return (
    <span className={`${SEGMENTO} ${MARCADO} max-w-56 pr-1.5`} title={cliente ? `Cliente: ${nome}` : nome}>
      {cliente ? <UserRound size={13} aria-hidden className="shrink-0 text-texto-suave" /> : null}
      <span className="truncate">{cliente ? <span className="sr-only">Cliente </span> : null}{nome}</span>
      <button type="button" aria-label={`Tirar ${nome} do filtro`} onClick={tirar} className="rounded-full p-0.5 text-texto-suave hover:bg-superficie/70 hover:text-texto"><X size={12} aria-hidden /></button>
    </span>
  );
}

interface PropsBusca {
  readonly nada: boolean;
  readonly pessoas: readonly string[];
  readonly clientes: readonly string[];
  readonly marcada: (o: Opcao) => boolean;
  readonly alternar: (o: Opcao) => void;
  readonly tirarUltima: () => void;
}

/** Rótulo, dica do campo e nome da lista conforme o que a busca acha (só clientes, só pessoas ou os dois). */
function textosDaBusca(comPessoas: boolean, comClientes: boolean) {
  if (!comPessoas) return { rotulo: 'Buscar cliente', dica: 'Nome do cliente…', lista: 'Clientes' };
  if (!comClientes) return { rotulo: 'Buscar pessoa', dica: 'Buscar pessoa…', lista: 'Pessoas' };
  return { rotulo: 'Buscar pessoa ou cliente', dica: 'Pessoa ou cliente…', lista: 'Pessoas e clientes' };
}

/** O que a busca mostra para o texto digitado: os clientes (só depois de digitar, e primeiro) e as pessoas que combinam. */
function opcoesDaBusca(pessoas: readonly string[], clientes: readonly string[], procura: string) {
  const daPessoa: Opcao[] = pessoas.filter((p) => sem(p).includes(procura)).map((nome) => ({ tipo: 'pessoa', nome }));
  const doCliente: Opcao[] = procura ? clientes.filter((c) => sem(c).includes(procura)).slice(0, MAX_CLIENTES).map((nome) => ({ tipo: 'cliente', nome })) : [];
  return { daPessoa, doCliente };
}

interface PropsLista {
  readonly id: string;
  readonly nome: string;
  readonly daPessoa: readonly Opcao[];
  readonly doCliente: readonly Opcao[];
  readonly comClientes: boolean;
  readonly procura: string;
  readonly foco: number;
  readonly setFoco: (i: number) => void;
  readonly marcada: (o: Opcao) => boolean;
  readonly alternar: (o: Opcao) => void;
}

function TituloGrupo({ texto }: { readonly texto: string }) {
  return <li role="presentation" className="px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wide text-texto-suave uppercase">{texto}</li>;
}

function ListaBusca({ id, nome, daPessoa, doCliente, comClientes, procura, foco, setFoco, marcada, alternar }: PropsLista) {
  const item = (o: Opcao, i: number) => (
    <li key={`${o.tipo}-${o.nome}`} id={`${id}-${i}`} role="option" aria-selected={marcada(o)} onPointerDown={(e) => e.preventDefault()} onClick={() => alternar(o)} onMouseEnter={() => setFoco(i)}
      className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-sm ${i === foco ? 'bg-primaria-suave' : ''}`}>
      <span className="truncate">{o.nome}</span>
      {marcada(o) ? <Check size={14} aria-hidden className="shrink-0 text-primaria-escura" /> : null}
    </li>
  );
  const vazia = daPessoa.length + doCliente.length === 0;
  return (
    <ul id={id} role="listbox" aria-multiselectable aria-label={nome} className="menu-surgir absolute top-full left-0 z-30 mt-2 max-h-72 w-64 max-w-[calc(100vw-2rem)] overflow-y-auto clay rounded-2xl p-1.5" data-lenis-prevent>
      {vazia ? <li className="px-3 py-2 text-sm text-texto-suave">{procura ? 'Ninguém com esse nome.' : 'Digite o nome do cliente.'}</li> : null}
      {doCliente.length > 0 ? <TituloGrupo texto="Clientes" /> : null}
      {doCliente.map((o, i) => item(o, i))}
      {daPessoa.length > 0 && doCliente.length > 0 ? <TituloGrupo texto="Equipe" /> : null}
      {daPessoa.map((o, i) => item(o, doCliente.length + i))}
      {!procura && comClientes && daPessoa.length > 0 ? <li className="px-3 pt-2 pb-1 text-xs text-texto-suave">Digite para achar um cliente.</li> : null}
    </ul>
  );
}

function Busca({ nada, pessoas, clientes, marcada, alternar, tirarUltima }: PropsBusca) {
  const [aberta, setAberta] = useState(false);
  const [texto, setTexto] = useState('');
  const [foco, setFoco] = useState(0);
  const id = useId();
  const fechar = () => { setAberta(false); setTexto(''); setFoco(0); };
  const caixa = useFora(aberta, fechar);
  const procura = sem(texto.trim());
  const { daPessoa, doCliente } = opcoesDaBusca(pessoas, clientes, procura);
  const lista = [...doCliente, ...daPessoa];
  const comClientes = clientes.length > 0;
  const t = textosDaBusca(pessoas.length > 0, comClientes);
  const teclar = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setFoco((f) => (f + (e.key === 'ArrowDown' ? 1 : -1) + lista.length) % Math.max(1, lista.length)); }
    else if (e.key === 'Enter') { e.preventDefault(); const o = lista[foco]; if (o) { alternar(o); setTexto(''); setFoco(0); } }
    else if (e.key === 'Escape') { e.stopPropagation(); fechar(); }
    else if (e.key === 'Backspace' && texto === '') tirarUltima();
  };
  if (!aberta) {
    return <button type="button" aria-label={t.rotulo} title={t.rotulo} onClick={() => setAberta(true)} className={`${SEGMENTO} px-2.5 text-texto-suave hover:text-texto`}><Search size={15} aria-hidden />{nada ? <span className="max-sm:sr-only">Buscar</span> : null}</button>;
  }
  return (
    <div ref={caixa} className="busca-pessoas relative">
      <label className="flex h-8 items-center gap-1.5 rounded-lg bg-superficie/80 px-2.5 shadow-[inset_0_1px_3px_rgb(56_61_75/0.12)]">
        <Search size={15} aria-hidden className="shrink-0 text-texto-suave" />
        <input autoFocus role="combobox" aria-expanded aria-controls={id} aria-label={t.rotulo} aria-activedescendant={lista[foco] ? `${id}-${foco}` : undefined}
          value={texto} onChange={(e) => { setTexto(e.currentTarget.value); setFoco(0); }} onKeyDown={teclar} placeholder={t.dica}
          className="w-36 min-w-0 bg-transparent text-sm outline-none placeholder:text-texto-suave" />
      </label>
      <ListaBusca id={id} nome={t.lista} daPessoa={daPessoa} doCliente={doCliente} comClientes={comClientes} procura={procura} foco={foco} setFoco={setFoco} marcada={marcada} alternar={alternar} />
    </div>
  );
}

/** Botão "Vendedores": lista com caixas de marcar, para a gestão ver um ou mais vendedores de uma vez. */
function EscolhaVendedores({ vendedores = [], escolhidas, alternar }: { readonly vendedores?: readonly string[] | undefined; readonly escolhidas: readonly string[]; readonly alternar: (nome: string) => void }) {
  const [aberta, setAberta] = useState(false);
  const caixa = useFora(aberta, () => setAberta(false));
  const id = useId();
  const marcados = vendedores.filter((v) => escolhidas.includes(v)).length;
  // Com um vendedor só, a lista não ajuda: a busca já basta.
  if (vendedores.length < 2) return null;
  return (
    <div ref={caixa} className="relative">
      <button type="button" aria-expanded={aberta} aria-controls={id} onClick={() => setAberta(!aberta)} onKeyDown={(e) => { if (e.key === 'Escape') setAberta(false); }}
        className={`${SEGMENTO} ${marcados > 0 ? 'font-medium text-texto' : 'text-texto-suave hover:text-texto'}`}>
        Vendedores{marcados > 0 ? <span className="rounded-full bg-primaria px-1.5 text-[11px] leading-4 text-white tabular-nums">{marcados}</span> : null}
        <ChevronDown size={14} aria-hidden className={`transition-transform ${aberta ? 'rotate-180' : ''}`} />
      </button>
      {aberta ? (
        <ul id={id} aria-label="Vendedores" className="menu-surgir absolute top-full left-0 z-30 mt-2 max-h-72 w-60 max-w-[calc(100vw-2rem)] overflow-y-auto clay rounded-2xl p-1.5" data-lenis-prevent
          onKeyDown={(e) => { if (e.key === 'Escape') setAberta(false); }}>
          {vendedores.map((v) => (
            <li key={v}>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-1.5 text-sm hover:bg-primaria-suave">
                <input type="checkbox" checked={escolhidas.includes(v)} onChange={() => alternar(v)} className="h-4 w-4 shrink-0 accent-primaria" />
                <span className="truncate">{v}</span>
              </label>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Atalho do vendedor: liga e desliga o filtro com os próprios negócios. */
function SoOsMeus({ meus = [], escolhidas, mudar }: { readonly meus?: readonly string[] | undefined; readonly escolhidas: readonly string[]; readonly mudar: (p: readonly string[]) => void }) {
  if (meus.length === 0) return null;
  const ligado = meus.every((m) => escolhidas.includes(m));
  return (
    <button type="button" aria-pressed={ligado} onClick={() => mudar(ligado ? escolhidas.filter((p) => !meus.includes(p)) : [...new Set([...escolhidas, ...meus])])}
      className={`${SEGMENTO} ${ligado ? MARCADO : 'text-texto-suave hover:text-texto'}`}>Só os meus</button>
  );
}

/** Vendedor e projetista: etiqueta travada com os próprios negócios e, ao lado, a busca de cliente. */
function FiltroTravado({ rotulo, etiquetas, busca }: { readonly rotulo: string | undefined; readonly etiquetas: ReactNode; readonly busca: ReactNode }) {
  return (
    <span role="group" aria-label="Pessoas e clientes" className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl bg-[var(--clay-neutro)] p-1">
      <span className={`${SEGMENTO} ${MARCADO}`}><Lock size={12} aria-hidden /> {rotulo}</span>
      {etiquetas}
      {busca}
    </span>
  );
}

export function FiltroPessoas({ escolhidas, mudar, pessoas, travado, rotuloTravado = '', clientes = [], clientesEscolhidos = [], mudarClientes, limpar, vendedores, meus }: Props) {
  const buscaCliente = mudarClientes !== undefined;
  const alternarCliente = (c: string) => mudarClientes?.(clientesEscolhidos.includes(c) ? clientesEscolhidos.filter((x) => x !== c) : [...clientesEscolhidos, c]);
  const alternarPessoa = (p: string) => mudar(escolhidas.includes(p) ? escolhidas.filter((x) => x !== p) : [...escolhidas, p]);
  const alternar = (o: Opcao) => { if (o.tipo === 'cliente') alternarCliente(o.nome); else alternarPessoa(o.nome); };
  const marcada = (o: Opcao) => (o.tipo === 'cliente' ? clientesEscolhidos : escolhidas).includes(o.nome);
  const etiquetasCliente = clientesEscolhidos.map((c) => <Etiqueta key={`c-${c}`} nome={c} cliente tirar={() => alternarCliente(c)} />);
  const tirarUltima = () => {
    if (clientesEscolhidos.length > 0) mudarClientes?.(clientesEscolhidos.slice(0, -1));
    else if (!travado) mudar(escolhidas.slice(0, -1));
  };
  const opcoesCliente = buscaCliente ? clientes : [];
  if (travado) return <FiltroTravado rotulo={rotuloTravado || escolhidas[0]} etiquetas={etiquetasCliente} busca={buscaCliente ? <Busca nada={false} pessoas={[]} clientes={opcoesCliente} marcada={marcada} alternar={alternar} tirarUltima={tirarUltima} /> : null} />;
  const nada = escolhidas.length === 0 && clientesEscolhidos.length === 0;
  return (
    <div role="group" aria-label="Pessoas e clientes" className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl bg-[var(--clay-neutro)] p-1 shadow-[inset_0_2px_4px_rgb(56_61_75/0.08)]">
      <button type="button" aria-pressed={nada} onClick={() => (limpar ? limpar() : mudar([]))} className={`${SEGMENTO} ${nada ? MARCADO : 'text-texto-suave hover:text-texto'}`}>Todos</button>
      <SoOsMeus meus={meus} escolhidas={escolhidas} mudar={mudar} />
      <EscolhaVendedores vendedores={vendedores} escolhidas={escolhidas} alternar={alternarPessoa} />
      {escolhidas.filter((p) => !meus?.includes(p)).map((p) => <Etiqueta key={p} nome={p} tirar={() => alternarPessoa(p)} />)}
      {etiquetasCliente}
      <Busca nada={nada} pessoas={pessoas} clientes={opcoesCliente} marcada={marcada} alternar={alternar} tirarUltima={tirarUltima} />
    </div>
  );
}
