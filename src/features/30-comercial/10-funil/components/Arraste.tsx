/**
 * DMC:    FTT-30-10-16-400A
 * Título: Comercial › Funil › Motor de arraste dos cards (mouse, toque e teclado) no Funil e nos workspaces
 * BREX:   FTT-00-00-00-022A
 *
 * Usa o dnd-kit. O card só começa a andar depois de 6 px (mouse) ou de segurar 0,2 s (toque), então
 * clique e rolagem continuam normais. Enquanto arrasta: o card flutua inclinado, fica um espaço
 * vazio no lugar dele, a coluna embaixo reage (aceita ou diz por que não) e mostra onde ele vai cair.
 * Ao soltar numa coluna que aceita, o card pousa com um pequeno assentamento. A posição dentro da
 * coluna vale: um espaço abre entre os cards onde ele vai cair (ordem manual, gravada no banco).
 * Pelo teclado: foco no card, Espaço pega, ← → trocam de coluna, ↑ ↓ sobem e descem, Espaço solta,
 * Esc cancela.
 * Ao soltar em outra coluna o card já fica lá, enquanto a confirmação está aberta; se a pessoa
 * cancela, ele volta voando para a coluna de onde saiu (PreviaDoArraste).
 */
import { createContext, Fragment, useContext, useMemo, useRef, useState, type HTMLAttributes, type ReactNode, type SyntheticEvent } from 'react';
import { ConfirmarMovimento } from './ConfirmarMovimento';
import { usePrevia, type Previa } from './PreviaDoArraste';
import {
  DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, pointerWithin, rectIntersection, useDraggable, useDroppable, useSensor, useSensors,
  type Activators, type Announcements, type CollisionDetection, type KeyboardSensorOptions, type DragEndEvent, type DragMoveEvent, type DragOverEvent, type DragStartEvent, type DropAnimation, type KeyboardCoordinateGetter,
} from '@dnd-kit/core';

interface EstadoArraste {
  readonly ativo: string | null;
  readonly sobre: string | null;
  /** Por que a coluna embaixo não aceita o card (vazio quando aceita). */
  readonly motivo: string;
  readonly altura: number;
  /** Card que acabou de pousar (ganha o assentamento). */
  readonly pousou: string | null;
  readonly habilitado: boolean;
  /** Coluna de onde o card saiu. */
  readonly origem: string | null;
  /** Onde o card cai na coluna embaixo (quantos cards ficam acima dele). */
  readonly indice: number;
  /** Cards que já pousaram: não repetem a entrada em cascata. */
  readonly quietos: ReadonlySet<string>;
}

const Contexto = createContext<EstadoArraste>({ ativo: null, sobre: null, motivo: '', altura: 0, pousou: null, habilitado: false, origem: null, indice: 0, quietos: new Set() });

/** Primeiro a coluna sob o ponteiro; no teclado (sem ponteiro), a que mais cobre o card. */
const colisao: CollisionDetection = (args) => {
  const sob = pointerWithin(args);
  return sob.length > 0 ? sob : rectIntersection(args);
};

/** ← e → levam o card para o topo da coluna vizinha; ↑ e ↓ andam meio card dentro da coluna. */
const coordenadasDoTeclado: KeyboardCoordinateGetter = (evento, { context }) => {
  const atual = context.collisionRect;
  if (!atual) return undefined;
  if (evento.code === 'ArrowUp' || evento.code === 'ArrowDown') {
    evento.preventDefault();
    return { x: atual.left, y: atual.top + (evento.code === 'ArrowDown' ? 1 : -1) * Math.max(48, atual.height * 0.6) };
  }
  if (evento.code !== 'ArrowLeft' && evento.code !== 'ArrowRight') return undefined;
  evento.preventDefault();
  const centro = atual.left + atual.width / 2;
  const colunas = [...context.droppableRects.values()].sort((a, b) => a.left - b.left);
  const alvo = evento.code === 'ArrowRight' ? colunas.find((r) => r.left > centro) : [...colunas].reverse().find((r) => r.left + r.width < centro);
  return alvo ? { x: alvo.left + (alvo.width - atual.width) / 2, y: alvo.top + 56 } : undefined;
};

const POUSO_MS = 700;

/**
 * Ordem manual dos cards (grava negocios.posicao). Fica desligada até a coluna existir no banco
 * (migração 20261204000010): desligada, o arraste se comporta como antes (troca de coluna, espaço no topo).
 */
export const ORDEM_MANUAL_LIGADA = false;

const ANIMACAO_DE_VOLTA: DropAnimation = { duration: 260, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' };

interface PropsQuadro {
  readonly habilitado: boolean;
  /** Por que o card `id` não pode ir para a coluna `alvo` (vazio quando pode). */
  readonly motivo: (id: string, alvo: string) => string;
  readonly soltar: (id: string, alvo: string) => void;
  /** Grava a posição do card na coluna (depois de soltar numa coluna que aceita, mesmo a de origem). */
  readonly posicionar: (id: string, alvo: string, indice: number) => void;
  /** Coluna em que o card está agora. */
  readonly colunaDe: (id: string) => string;
  /** Card desenhado flutuando (sem botões ativos). */
  readonly flutuante: (id: string) => ReactNode;
  /** Nomes para o leitor de tela. */
  readonly nomeDoCard: (id: string) => string;
  readonly nomeDaColuna: (alvo: string) => string;
  /** Se soltar o card `id` em `alvo` pede confirmação (padrão: sim, ao trocar de coluna). */
  readonly pedeConfirmacao?: (id: string, alvo: string) => boolean;
  /** As colunas, desenhadas com o card solto já no destino (enquanto a mudança não vale). */
  readonly children: (previa: Previa | null) => ReactNode;
}

/** Com a ordem manual ligada, o card solto aparece na posição em que caiu. */
export function naOrdemDaPrevia<T extends { readonly id: string }>(lista: readonly T[], coluna: string, previa: Previa | null): readonly T[] {
  if (!ORDEM_MANUAL_LIGADA || previa?.alvo !== coluna) return lista;
  const item = lista.find((x) => x.id === previa.id);
  if (!item) return lista;
  const sem = lista.filter((x) => x.id !== previa.id);
  return [...sem.slice(0, previa.indice), item, ...sem.slice(previa.indice)];
}

function avisos(nomeDoCard: (id: string) => string, nomeDaColuna: (alvo: string) => string): Announcements {
  const nome = (id: string | number) => nomeDoCard(String(id));
  const coluna = (id: string | number | undefined) => (id === undefined ? 'fora das colunas' : nomeDaColuna(String(id)));
  return {
    onDragStart: ({ active }) => `Pegou ${nome(active.id)}. Setas ← → trocam de coluna, ↑ ↓ mudam a posição, Espaço solta e Esc cancela.`,
    onDragOver: ({ active, over }) => `${nome(active.id)} sobre ${coluna(over?.id)}.`,
    onDragEnd: ({ active, over }) => `${nome(active.id)} solto em ${coluna(over?.id)}.`,
    onDragCancel: ({ active }) => `Arraste de ${nome(active.id)} cancelado.`,
  };
}

/** Teclado só pega o card quando o foco está nele mesmo (Espaço num botão de dentro continua sendo do botão). */
class TecladoDoCard extends KeyboardSensor {
  static override activators: Activators<KeyboardSensorOptions> = [{
    eventName: 'onKeyDown',
    handler: (evento: SyntheticEvent, opcoes, contexto) => evento.target === evento.currentTarget && (KeyboardSensor.activators[0]?.handler(evento, opcoes, contexto) ?? false),
  }];
}

/** Sensores: mouse com limite de 6 px, toque com 0,2 s segurando, teclado com ← →. */
function useSensores() {
  return useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(TecladoDoCard, { coordinateGetter: coordenadasDoTeclado, keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] } }),
  );
}

function escala(): number {
  const z = Number.parseFloat(getComputedStyle(document.documentElement).zoom);
  return Number.isFinite(z) && z > 0 ? z : 1;
}

/**
 * Quantos cards da coluna `alvo` ficam acima do card que está no ar (pelo meio dele). O espaço já
 * aberto empurra os cards de baixo; essa folga é descontada para o espaço não ficar pulando.
 */
function indiceNaColuna(alvo: string, ativo: string, meioY: number): number {
  const coluna = document.querySelector(`[data-alvo="${CSS.escape(alvo)}"]`);
  if (!coluna) return 0;
  const espaco = coluna.querySelector('.espaco-soltar:not(.espaco-soltar-nao)');
  const folga = espaco ? espaco.getBoundingClientRect().height + 10 * escala() : 0;
  const cards = [...coluna.querySelectorAll<HTMLElement>('[data-cartao]')].filter((c) => c.dataset.cartao !== ativo);
  return cards.filter((c) => {
    const r = c.getBoundingClientRect();
    const depoisDoEspaco = espaco !== null && (espaco.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    return r.top + r.height / 2 - (depoisDoEspaco ? folga : 0) < meioY;
  }).length;
}

const meioDoCard = (e: DragMoveEvent | DragOverEvent): number | null => {
  const r = e.active.rect.current.translated;
  return r ? r.top + r.height / 2 : null;
};

let fimDoUltimoArraste = 0;

/** true logo depois de soltar um card: o clique que o navegador dispara ao soltar não abre o card. */
export function acabouDeArrastar(): boolean {
  return performance.now() - fimDoUltimoArraste < 300;
}

/**
 * Card que acabou de pousar faz o assentamento e depois fica quieto: sem isso, ao sair da classe
 * de pouso ele repetiria a entrada em cascata da coluna (sumia e voltava).
 */
function usePouso() {
  const [pousou, setPousou] = useState<string | null>(null);
  const [quietos, setQuietos] = useState<ReadonlySet<string>>(() => new Set());
  const relogio = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const marcar = (id: string) => {
    setPousou(id);
    setQuietos((q) => (q.has(id) ? q : new Set([...q, id])));
    clearTimeout(relogio.current);
    relogio.current = setTimeout(() => setPousou(null), POUSO_MS);
  };
  return { pousou, quietos, marcar };
}

/** O que acontece ao soltar: volta ao lugar, pede confirmação, troca de coluna e/ou só reordena. */
function desfecho(mesmaColuna: boolean, motivo: string, pede: () => boolean) {
  const vale = mesmaColuna || motivo === '';
  return { vale, troca: !mesmaColuna, confirma: vale && !mesmaColuna && pede() };
}

export function QuadroArrastavel({ habilitado, motivo, soltar, posicionar, colunaDe, flutuante, nomeDoCard, nomeDaColuna, pedeConfirmacao = () => true, children }: PropsQuadro) {
  const sensores = useSensores();
  const [ativo, setAtivo] = useState<string | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);
  const [indice, setIndice] = useState(0);
  const [altura, setAltura] = useState(0);
  const [voltar, setVoltar] = useState(true);
  const [origem, setOrigem] = useState<string | null>(null);
  const { pousou, quietos, marcar } = usePouso();
  const { previa, mostrar, devolver, aguardar } = usePrevia(colunaDe);
  const [perguntando, setPerguntando] = useState(false);
  const concluir = (p: Previa) => {
    soltar(p.id, p.alvo);
    if (ORDEM_MANUAL_LIGADA) posicionar(p.id, p.alvo, p.indice);
    aguardar(p);
  };
  const motivoSobre = ativo !== null && sobre !== null && sobre !== origem ? motivo(ativo, sobre) : '';
  const estado = useMemo(() => ({ ativo, sobre, motivo: motivoSobre, altura, pousou, quietos, habilitado, origem, indice }), [ativo, sobre, motivoSobre, altura, pousou, quietos, habilitado, origem, indice]);
  const acompanhar = (e: DragMoveEvent | DragOverEvent) => {
    const alvo = e.over ? String(e.over.id) : null;
    setSobre(alvo);
    const meio = meioDoCard(e);
    if (ORDEM_MANUAL_LIGADA && alvo !== null && meio !== null) setIndice(indiceNaColuna(alvo, String(e.active.id), meio));
  };
  const parar = () => { fimDoUltimoArraste = performance.now(); setAtivo(null); setSobre(null); setOrigem(null); };
  const inicio = (e: DragStartEvent) => {
    setAtivo(String(e.active.id));
    setOrigem(colunaDe(String(e.active.id)));
    setAltura(e.active.rect.current.initial?.height ?? 0);
    setVoltar(true);
  };
  const fim = (e: DragEndEvent) => {
    const id = String(e.active.id);
    const alvo = e.over ? String(e.over.id) : null;
    parar();
    if (alvo === null || origem === null) { setVoltar(true); return; }
    const d = desfecho(alvo === origem, alvo === origem ? '' : motivo(id, alvo), () => pedeConfirmacao(id, alvo));
    setVoltar(!d.vale);
    if (!d.vale) return;
    marcar(id);
    if (!d.troca) { if (ORDEM_MANUAL_LIGADA) posicionar(id, alvo, indice); return; }
    // Trocou de coluna: o card fica onde caiu enquanto a mudança é confirmada.
    const p = { id, de: origem, alvo, indice };
    mostrar(p);
    if (d.confirma) setPerguntando(true);
    else concluir(p);
  };
  return (
    <Contexto.Provider value={estado}>
      <DndContext sensors={sensores} collisionDetection={colisao} onDragStart={inicio} onDragMove={acompanhar} onDragOver={acompanhar} onDragEnd={fim} onDragCancel={parar}
        accessibility={{ announcements: avisos(nomeDoCard, nomeDaColuna), screenReaderInstructions: { draggable: 'Para mover este card: Espaço pega, setas ← → trocam de coluna, ↑ ↓ mudam a posição, Espaço solta, Esc cancela.' } }}>
        {children(previa)}
        <DragOverlay dropAnimation={voltar ? ANIMACAO_DE_VOLTA : null} zIndex={60}>
          {ativo !== null ? <div className="cartao-flutuante">{flutuante(ativo)}</div> : null}
        </DragOverlay>
      </DndContext>
      {perguntando && previa ? <ConfirmarMovimento card={nomeDoCard(previa.id)} de={nomeDaColuna(previa.de)} para={nomeDaColuna(previa.alvo)} cancelar={() => { setPerguntando(false); devolver(previa); }} confirmar={() => { setPerguntando(false); concluir(previa); }} /> : null}
    </Contexto.Provider>
  );
}

/** Card que pode ser arrastado. Sem quadro em volta (ou sem permissão), fica parado. */
export function useCartaoArrastavel(id: string) {
  const { habilitado, ativo, pousou, quietos } = useContext(Contexto);
  const { setNodeRef, listeners, attributes } = useDraggable({ id, disabled: !habilitado });
  const estado = ativo === id ? 'cartao-origem' : pousou === id ? 'cartao-pousou' : quietos.has(id) ? 'cartao-quieto' : '';
  const props: HTMLAttributes<HTMLElement> = habilitado ? { ...listeners, ...attributes, 'aria-roledescription': 'card arrastável' } : {};
  return {
    prender: setNodeRef,
    props,
    estado,
  };
}

/** Coluna que recebe cards: diz se o card está por cima e se ela aceita. */
export function useColunaAlvo(id: string) {
  const { ativo, sobre, motivo, altura, indice, origem } = useContext(Contexto);
  const { setNodeRef } = useDroppable({ id });
  const emCima = ativo !== null && sobre === id && (ORDEM_MANUAL_LIGADA || origem !== id);
  return { prender: setNodeRef, emCima, motivo: emCima ? motivo : '', altura, arrastando: ativo !== null, ativo, indice };
}

interface PropsLista<T extends { readonly id: string }> {
  readonly lista: readonly T[];
  readonly alvo: { readonly emCima: boolean; readonly motivo: string; readonly ativo: string | null; readonly indice: number; readonly altura: number };
  /** Desenha o card; `escondido` = é o card no ar, sobre a própria coluna. */
  readonly card: (item: T, escondido: boolean) => ReactNode;
}

/**
 * Cards da coluna com o espaço aberto onde o card no ar vai cair. Na própria coluna dele, o card some
 * do lugar antigo (fica montado e escondido no fim, para o arraste não perder o elemento).
 */
export function ListaComEspaco<T extends { readonly id: string }>({ lista, alvo, card }: PropsLista<T>) {
  const abre = alvo.emCima && !alvo.motivo;
  const sem = abre ? lista.filter((x) => x.id !== alvo.ativo) : lista;
  const proprio = abre ? lista.find((x) => x.id === alvo.ativo) : undefined;
  const i = Math.max(0, Math.min(alvo.indice, sem.length));
  return (
    <div className="cascata flex flex-col gap-2.5">
      {sem.slice(0, abre ? i : sem.length).map((x) => <Fragment key={x.id}>{card(x, false)}</Fragment>)}
      {abre ? <EspacoDeSoltar key="espaco" altura={alvo.altura} /> : null}
      {abre ? sem.slice(i).map((x) => <Fragment key={x.id}>{card(x, false)}</Fragment>) : null}
      {proprio ? <Fragment key={proprio.id}>{card(proprio, true)}</Fragment> : null}
    </div>
  );
}

/** Classe da coluna enquanto há um card no ar: aceita (realça) ou recusa (apaga um pouco). */
export function classeDoAlvo(alvo: { readonly emCima: boolean; readonly motivo: string; readonly arrastando: boolean }): string {
  if (!alvo.arrastando) return '';
  if (!alvo.emCima) return 'coluna-espera';
  return alvo.motivo ? 'coluna-recusa' : 'coluna-aceita';
}

/** Por que a coluna não aceita o card, no topo dela. */
export function AvisoDeRecusa({ motivo }: { readonly motivo: string }) {
  if (!motivo) return null;
  return <p role="status" className="espaco-soltar espaco-soltar-nao rounded-[1.25rem] border-2 border-dashed border-erro/40 bg-erro/5 px-3 py-2.5 text-xs text-erro">{motivo}</p>;
}

/** O espaço aberto entre os cards, onde o card vai cair. */
export function EspacoDeSoltar({ altura }: { readonly altura: number }) {
  return <div aria-hidden className="espaco-soltar flex items-center justify-center rounded-[1.25rem] border-2 border-dashed border-primaria/50 bg-superficie/50 text-xs font-medium text-primaria" style={{ height: Math.max(56, Math.min(altura, 220)) }}>Solte aqui</div>;
}
