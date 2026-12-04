/**
 * DMC:    FTT-30-40-20-410A
 * Título: Comercial › Clientes › Janela de novo lead por cima da tela, com rascunho minimizado no rodapé
 * BREX:   FTT-00-00-00-022A
 *
 * Clicar fora (ou Esc) fecha a janela vazia. Se já tem algo digitado, ela não perde nada: encolhe
 * para uma pílula no rodapé, no centro, e um clique na pílula devolve o formulário como estava.
 * O X descarta (pergunta antes, se houver rascunho). Depois de cadastrar, a pílula vira o aviso
 * "Lead cadastrado" com o link da ficha, que some sozinho.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Check, Minus, PenLine, Plus, X } from 'lucide-react';
import { Botao } from '@/components/ui';
import type { Perfil } from '@/features/10-acesso';
import { abrirNovoLead, esquecerCriado, fecharNovoLead, leadCriado, minimizarNovoLead, useJanelaNovoLead } from '../../00-base/janelaNovoLead';
import { FormNovoLead } from './NovoLead';

const AVISO_MS = 6000;
const PILULA = 'janela-pilula fixed bottom-5 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-1 rounded-full bg-chumbo p-1.5 pl-4 text-sm text-white shadow-[0_18px_40px_-14px_rgb(56_61_75/0.6)]';

/** Abre o <dialog> quando a janela está aberta e fecha (sem desmontar) quando minimiza. */
function useDialogo(aberta: boolean) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberta && !d.open) d.showModal();
    if (!aberta && d.open) d.close();
  }, [aberta]);
  return ref;
}

interface PropsCabeca {
  readonly preenchido: boolean;
  readonly descartando: boolean;
  readonly setDescartando: (v: boolean) => void;
}

function Cabecalho({ preenchido, descartando, setDescartando }: PropsCabeca) {
  const BOTAO = 'rounded-full p-1.5 text-texto-suave hover:bg-borda/60 hover:text-texto';
  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Novo lead</h2>
        <span className="flex gap-1">
          {preenchido ? <button type="button" aria-label="Minimizar (guarda o rascunho)" title="Minimizar (guarda o rascunho)" onClick={minimizarNovoLead} className={BOTAO}><Minus size={18} aria-hidden /></button> : null}
          <button type="button" aria-label="Fechar" title="Fechar" onClick={() => (preenchido ? setDescartando(true) : fecharNovoLead())} className={BOTAO}><X size={18} aria-hidden /></button>
        </span>
      </header>
      {descartando ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-alerta/10 p-3 text-sm">
          <span>Descartar o que já foi preenchido?</span>
          <span className="flex gap-2">
            <Botao variante="secundario" className="h-8" onClick={() => setDescartando(false)}>Continuar</Botao>
            <Botao className="h-8" onClick={fecharNovoLead}>Descartar</Botao>
          </span>
        </div>
      ) : null}
    </>
  );
}

/** Pílula do rodapé: o rascunho guardado, ou o aviso de lead cadastrado. */
function Pilula({ nome, criado }: { readonly nome: string; readonly criado: { readonly id: string; readonly nome: string } | null }) {
  useEffect(() => {
    if (!criado) return undefined;
    const t = setTimeout(esquecerCriado, AVISO_MS);
    return () => clearTimeout(t);
  }, [criado]);
  if (criado) {
    return createPortal(
      <div role="status" className={PILULA}>
        <Check size={16} aria-hidden className="text-sucesso" /> <span className="truncate">Lead cadastrado: {criado.nome}</span>
        <Link to={`/comercial/clientes/${criado.id}`} onClick={esquecerCriado} className="ml-2 rounded-full bg-white/15 px-3 py-1.5 font-medium hover:bg-white/25">Abrir ficha</Link>
      </div>,
      document.body,
    );
  }
  return createPortal(
    <div className={PILULA}>
      <button type="button" onClick={abrirNovoLead} className="flex min-w-0 items-center gap-2 rounded-full py-1.5 pr-2 font-medium hover:text-white/85">
        <PenLine size={15} aria-hidden className="shrink-0" /> <span className="truncate">Novo lead{nome ? `: ${nome}` : ''}</span> <span className="shrink-0 text-xs text-white/60">rascunho</span>
      </button>
      <button type="button" onClick={abrirNovoLead} className="rounded-full bg-white/15 px-3 py-1.5 font-medium hover:bg-white/25">Continuar</button>
      <button type="button" aria-label="Descartar rascunho" title="Descartar rascunho" onClick={fecharNovoLead} className="rounded-full p-1.5 text-white/70 hover:bg-white/15 hover:text-white"><X size={15} aria-hidden /></button>
    </div>,
    document.body,
  );
}

export function JanelaNovoLead({ perfil }: { readonly perfil: Perfil }) {
  const { estado, vez, criado } = useJanelaNovoLead();
  const [rascunho, setRascunho] = useState({ nome: '', preenchido: false });
  const [descartando, setDescartando] = useState(false);
  const dialogo = useDialogo(estado === 'aberta');
  const mexeu = useCallback((nome: string, preenchido: boolean) => setRascunho({ nome, preenchido }), []);
  // Clicar fora ou Esc: com rascunho, minimiza; vazia, fecha.
  const sair = () => { setDescartando(false); if (rascunho.preenchido) minimizarNovoLead(); else fecharNovoLead(); };
  return (
    <>
      {estado === 'fechada' ? null : (
        <dialog ref={dialogo} aria-label="Novo lead" onCancel={(e) => { e.preventDefault(); sair(); }} onClick={(e) => { if (e.target === dialogo.current) sair(); }}
          className="janela-lead m-auto max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain clay rounded-3xl p-0 text-texto shadow-2xl backdrop:bg-chumbo/45" data-lenis-prevent>
          <div className="flex flex-col gap-4 p-5 sm:p-6">
            <Cabecalho preenchido={rascunho.preenchido} descartando={descartando} setDescartando={setDescartando} />
            <FormNovoLead key={vez} perfil={perfil} aoMexer={mexeu} aoCriar={(id, nome) => { setRascunho({ nome: '', preenchido: false }); leadCriado(id, nome); }} />
          </div>
        </dialog>
      )}
      {estado === 'minimizada' || criado ? <Pilula nome={rascunho.nome} criado={criado} /> : null}
    </>
  );
}

/** Botão "Novo lead" que abre a janela (ou volta ao rascunho minimizado). */
export function BotaoNovoLead() {
  const { estado } = useJanelaNovoLead();
  const rascunho = estado === 'minimizada';
  return <Botao onClick={abrirNovoLead}>{rascunho ? <PenLine size={16} aria-hidden /> : <Plus size={16} aria-hidden />} {rascunho ? 'Continuar lead' : 'Novo lead'}</Botao>;
}
