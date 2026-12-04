/**
 * DMC:    FTT-30-10-76-400A
 * Título: Comercial › Funil › Filtro de pessoas: "Todos" ou busca que escolhe uma ou mais pessoas
 * BREX:   FTT-00-00-00-022A
 *
 * Duas formas: "Todos", ou a lupa, que abre um campo de busca (fechado por padrão). Digitando, a lista
 * mostra quem combina; cada escolha vira uma etiqueta e o funil mostra os negócios de qualquer uma
 * delas. Teclado: ↑ ↓ andam na lista, Enter escolhe, Backspace no campo vazio tira a última, Esc fecha.
 * Vendedor e projetista não escolhem: veem uma etiqueta travada com os próprios negócios.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, Lock, Search, X } from 'lucide-react';

interface Props {
  readonly escolhidas: readonly string[];
  readonly mudar: (pessoas: readonly string[]) => void;
  readonly pessoas: readonly string[];
  readonly travado: boolean;
  readonly rotuloTravado?: string;
}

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

function Etiqueta({ nome, tirar }: { readonly nome: string; readonly tirar: () => void }) {
  return (
    <span className={`${SEGMENTO} ${MARCADO} pr-1.5`}>
      {nome}
      <button type="button" aria-label={`Tirar ${nome} do filtro`} onClick={tirar} className="rounded-full p-0.5 text-texto-suave hover:bg-superficie/70 hover:text-texto"><X size={12} aria-hidden /></button>
    </span>
  );
}

interface PropsBusca {
  readonly escolhidas: readonly string[];
  readonly pessoas: readonly string[];
  readonly alternar: (p: string) => void;
  readonly tirarUltima: () => void;
}

function Busca({ escolhidas, pessoas, alternar, tirarUltima }: PropsBusca) {
  const [aberta, setAberta] = useState(false);
  const [texto, setTexto] = useState('');
  const [foco, setFoco] = useState(0);
  const id = useId();
  const fechar = () => { setAberta(false); setTexto(''); setFoco(0); };
  const caixa = useFora(aberta, fechar);
  const lista = pessoas.filter((p) => sem(p).includes(sem(texto.trim())));
  const teclar = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setFoco((f) => (f + (e.key === 'ArrowDown' ? 1 : -1) + lista.length) % Math.max(1, lista.length)); }
    else if (e.key === 'Enter') { e.preventDefault(); const p = lista[foco]; if (p) { alternar(p); setTexto(''); } }
    else if (e.key === 'Escape') { e.stopPropagation(); fechar(); }
    else if (e.key === 'Backspace' && texto === '') tirarUltima();
  };
  if (!aberta) {
    return <button type="button" aria-label="Escolher pessoas" title="Escolher pessoas" onClick={() => setAberta(true)} className={`${SEGMENTO} px-2.5 text-texto-suave hover:text-texto`}><Search size={15} aria-hidden />{escolhidas.length === 0 ? <span className="max-sm:sr-only">Pessoas</span> : null}</button>;
  }
  return (
    <div ref={caixa} className="busca-pessoas relative">
      <label className="flex h-8 items-center gap-1.5 rounded-lg bg-superficie/80 px-2.5 shadow-[inset_0_1px_3px_rgb(56_61_75/0.12)]">
        <Search size={15} aria-hidden className="shrink-0 text-texto-suave" />
        <input autoFocus role="combobox" aria-expanded aria-controls={id} aria-label="Buscar pessoa" aria-activedescendant={lista[foco] ? `${id}-${foco}` : undefined}
          value={texto} onChange={(e) => { setTexto(e.currentTarget.value); setFoco(0); }} onKeyDown={teclar} placeholder="Buscar pessoa…"
          className="w-36 min-w-0 bg-transparent text-sm outline-none placeholder:text-texto-suave" />
      </label>
      <ul id={id} role="listbox" aria-multiselectable aria-label="Pessoas" className="menu-surgir absolute top-full left-0 z-30 mt-2 max-h-64 w-56 overflow-y-auto clay rounded-2xl p-1.5" data-lenis-prevent>
        {lista.length === 0 ? <li className="px-3 py-2 text-sm text-texto-suave">Ninguém com esse nome.</li> : null}
        {lista.map((p, i) => {
          const marcada = escolhidas.includes(p);
          return (
            <li key={p} id={`${id}-${i}`} role="option" aria-selected={marcada} onPointerDown={(e) => e.preventDefault()} onClick={() => alternar(p)} onMouseEnter={() => setFoco(i)}
              className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-sm ${i === foco ? 'bg-primaria-suave' : ''}`}>
              <span className="truncate">{p}</span>
              {marcada ? <Check size={14} aria-hidden className="shrink-0 text-primaria-escura" /> : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function FiltroPessoas({ escolhidas, mudar, pessoas, travado, rotuloTravado = '' }: Props) {
  if (travado) {
    return <span role="group" aria-label="Pessoas" className="inline-flex rounded-xl bg-[var(--clay-neutro)] p-1"><span className={`${SEGMENTO} ${MARCADO}`}><Lock size={12} aria-hidden /> {rotuloTravado || escolhidas[0]}</span></span>;
  }
  const alternar = (p: string) => mudar(escolhidas.includes(p) ? escolhidas.filter((x) => x !== p) : [...escolhidas, p]);
  return (
    <div role="group" aria-label="Pessoas" className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl bg-[var(--clay-neutro)] p-1 shadow-[inset_0_2px_4px_rgb(56_61_75/0.08)]">
      <button type="button" aria-pressed={escolhidas.length === 0} onClick={() => mudar([])} className={`${SEGMENTO} ${escolhidas.length === 0 ? MARCADO : 'text-texto-suave hover:text-texto'}`}>Todos</button>
      {escolhidas.map((p) => <Etiqueta key={p} nome={p} tirar={() => alternar(p)} />)}
      <Busca escolhidas={escolhidas} pessoas={pessoas} alternar={alternar} tirarUltima={() => mudar(escolhidas.slice(0, -1))} />
    </div>
  );
}
