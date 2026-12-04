/**
 * DMC:    FTT-30-10-16-400A
 * Título: Comercial › Funil › Motor de arraste dos cards (mouse, toque e teclado) no Funil e nos workspaces
 * BREX:   FTT-00-00-00-022A
 *
 * Usa o dnd-kit. O card só começa a andar depois de 6 px (mouse) ou de segurar 0,2 s (toque), então
 * clique e rolagem continuam normais. Enquanto arrasta: o card flutua inclinado, fica um espaço
 * vazio no lugar dele, a coluna embaixo reage (aceita ou diz por que não) e mostra onde ele vai cair.
 * Ao soltar numa coluna que aceita, o card pousa com um pequeno assentamento. Pelo teclado: foco no
 * card, Espaço pega, ← → trocam de coluna, Espaço solta, Esc cancela.
 */
import { createContext, useContext, useMemo, useRef, useState, type ReactNode, type SyntheticEvent } from 'react';
import {
  DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, pointerWithin, rectIntersection, useDraggable, useDroppable, useSensor, useSensors,
  type Activators, type Announcements, type CollisionDetection, type KeyboardSensorOptions, type DragEndEvent, type DragOverEvent, type DragStartEvent, type DropAnimation, type KeyboardCoordinateGetter,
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
  /** Coluna de onde o card saiu (ali não aparece o "Solte aqui": o espaço vazio já está lá). */
  readonly origem: string | null;
}

const Contexto = createContext<EstadoArraste>({ ativo: null, sobre: null, motivo: '', altura: 0, pousou: null, habilitado: false, origem: null });

/** Primeiro a coluna sob o ponteiro; no teclado (sem ponteiro), a que mais cobre o card. */
const colisao: CollisionDetection = (args) => {
  const sob = pointerWithin(args);
  return sob.length > 0 ? sob : rectIntersection(args);
};

/** ← e → levam o card para o meio do topo da coluna vizinha; ↑ e ↓ não fazem nada (sem ordem manual). */
const coordenadasDoTeclado: KeyboardCoordinateGetter = (evento, { context }) => {
  const atual = context.collisionRect;
  if (!atual || (evento.code !== 'ArrowLeft' && evento.code !== 'ArrowRight')) return undefined;
  evento.preventDefault();
  const centro = atual.left + atual.width / 2;
  const colunas = [...context.droppableRects.values()].sort((a, b) => a.left - b.left);
  const alvo = evento.code === 'ArrowRight' ? colunas.find((r) => r.left > centro) : [...colunas].reverse().find((r) => r.left + r.width < centro);
  return alvo ? { x: alvo.left + (alvo.width - atual.width) / 2, y: alvo.top + 56 } : undefined;
};

const POUSO_MS = 700;

const ANIMACAO_DE_VOLTA: DropAnimation = { duration: 260, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' };

interface PropsQuadro {
  readonly habilitado: boolean;
  /** Por que o card `id` não pode ir para a coluna `alvo` (vazio quando pode). */
  readonly motivo: (id: string, alvo: string) => string;
  readonly soltar: (id: string, alvo: string) => void;
  /** Coluna em que o card está agora. */
  readonly colunaDe: (id: string) => string;
  /** Card desenhado flutuando (sem botões ativos). */
  readonly flutuante: (id: string) => ReactNode;
  /** Nomes para o leitor de tela. */
  readonly nomeDoCard: (id: string) => string;
  readonly nomeDaColuna: (alvo: string) => string;
  readonly children: ReactNode;
}

function avisos(nomeDoCard: (id: string) => string, nomeDaColuna: (alvo: string) => string): Announcements {
  const nome = (id: string | number) => nomeDoCard(String(id));
  const coluna = (id: string | number | undefined) => (id === undefined ? 'fora das colunas' : nomeDaColuna(String(id)));
  return {
    onDragStart: ({ active }) => `Pegou ${nome(active.id)}. Use as setas para trocar de coluna, Espaço para soltar e Esc para cancelar.`,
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

export function QuadroArrastavel({ habilitado, motivo, soltar, colunaDe, flutuante, nomeDoCard, nomeDaColuna, children }: PropsQuadro) {
  const sensores = useSensores();
  const [ativo, setAtivo] = useState<string | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);
  const [altura, setAltura] = useState(0);
  const [pousou, setPousou] = useState<string | null>(null);
  const [voltar, setVoltar] = useState(true);
  const relogio = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [origem, setOrigem] = useState<string | null>(null);
  const motivoSobre = ativo !== null && sobre !== null && sobre !== origem ? motivo(ativo, sobre) : '';
  const estado = useMemo(() => ({ ativo, sobre, motivo: motivoSobre, altura, pousou, habilitado, origem }), [ativo, sobre, motivoSobre, altura, pousou, habilitado, origem]);
  const inicio = (e: DragStartEvent) => {
    setAtivo(String(e.active.id));
    setOrigem(colunaDe(String(e.active.id)));
    setAltura(e.active.rect.current.initial?.height ?? 0);
    setVoltar(true);
  };
  const fim = (e: DragEndEvent) => {
    const id = String(e.active.id);
    const alvo = e.over ? String(e.over.id) : null;
    const vale = alvo !== null && alvo !== origem && motivo(id, alvo) === '';
    setVoltar(!vale);
    setAtivo(null);
    setSobre(null);
    if (alvo === null || alvo === origem) return;
    soltar(id, alvo);
    if (!vale) return;
    setPousou(id);
    clearTimeout(relogio.current);
    relogio.current = setTimeout(() => setPousou(null), POUSO_MS);
  };
  return (
    <Contexto.Provider value={estado}>
      <DndContext sensors={sensores} collisionDetection={colisao} onDragStart={inicio} onDragOver={(e: DragOverEvent) => setSobre(e.over ? String(e.over.id) : null)} onDragEnd={fim} onDragCancel={() => { setAtivo(null); setSobre(null); }}
        accessibility={{ announcements: avisos(nomeDoCard, nomeDaColuna), screenReaderInstructions: { draggable: 'Para mover este card: Espaço pega, setas ← → trocam de coluna, Espaço solta, Esc cancela.' } }}>
        {children}
        <DragOverlay dropAnimation={voltar ? ANIMACAO_DE_VOLTA : null} zIndex={60}>
          {ativo !== null ? <div className="cartao-flutuante">{flutuante(ativo)}</div> : null}
        </DragOverlay>
      </DndContext>
    </Contexto.Provider>
  );
}

/** Card que pode ser arrastado. Sem quadro em volta (ou sem permissão), fica parado. */
export function useCartaoArrastavel(id: string) {
  const { habilitado, ativo, pousou } = useContext(Contexto);
  const { setNodeRef, listeners, attributes } = useDraggable({ id, disabled: !habilitado });
  return {
    prender: setNodeRef,
    props: habilitado ? { ...listeners, ...attributes, 'aria-roledescription': 'card arrastável' } : {},
    arrastando: ativo === id,
    pousou: pousou === id,
  };
}

/** Coluna que recebe cards: diz se o card está por cima e se ela aceita. */
export function useColunaAlvo(id: string) {
  const { ativo, sobre, motivo, altura, origem } = useContext(Contexto);
  const { setNodeRef } = useDroppable({ id });
  const emCima = ativo !== null && sobre === id && origem !== id;
  return { prender: setNodeRef, emCima, motivo: emCima ? motivo : '', altura, arrastando: ativo !== null };
}

/** Classe da coluna enquanto há um card no ar: aceita (realça) ou recusa (apaga um pouco). */
export function classeDoAlvo(alvo: { readonly emCima: boolean; readonly motivo: string; readonly arrastando: boolean }): string {
  if (!alvo.arrastando) return '';
  if (!alvo.emCima) return 'coluna-espera';
  return alvo.motivo ? 'coluna-recusa' : 'coluna-aceita';
}

/** Onde o card vai cair (ou por que não cai), no topo da coluna que está embaixo dele. */
export function EspacoDeSoltar({ emCima, motivo, altura }: { readonly emCima: boolean; readonly motivo: string; readonly altura: number }) {
  if (!emCima) return null;
  if (motivo) return <p role="status" className="espaco-soltar espaco-soltar-nao rounded-[1.25rem] border-2 border-dashed border-erro/40 bg-erro/5 px-3 py-2.5 text-xs text-erro">{motivo}</p>;
  return <div aria-hidden className="espaco-soltar flex items-center justify-center rounded-[1.25rem] border-2 border-dashed border-primaria/50 bg-superficie/50 text-xs font-medium text-primaria" style={{ height: Math.max(56, Math.min(altura, 220)) }}>Solte aqui</div>;
}
