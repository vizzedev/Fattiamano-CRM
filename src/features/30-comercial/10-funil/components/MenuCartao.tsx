/**
 * DMC:    FTT-30-10-60-400A
 * Título: Comercial › Funil › Menu "⋯" do card (remarcar, agenda, nutrição, perdido)
 * BREX:   FTT-00-00-00-022A
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MoreHorizontal } from 'lucide-react';
import { irPara } from '../../00-base/acoes-agenda';
import { desbloquear } from '../../00-base/acoes-bloqueio';
import { marcarPerdido } from '../../00-base/acoes-negocio';
import { compromissoDaEtapa, PENDENTES, ROTULO_COMPROMISSO } from '../../00-base/etapas';
import { linkGoogleAgenda } from '../../00-base/google-agenda';
import type { Negocio } from '../../00-base/schemas';
import { DialogoAgendar } from './DialogoAgendar';
import { DialogoBloqueio } from './DialogoBloqueio';

const MOTIVOS = ['Preço', 'Prazo', 'Fechou com concorrente', 'Desistiu da obra', 'Sem retorno'] as const;
const ITEM = 'block w-full rounded-md px-3 py-1.5 text-left text-sm hover:bg-primaria-suave';

interface Props {
  readonly negocio: Negocio;
  readonly nomeCliente: string;
  readonly autor: string;
}

function ItensCompromisso({ negocio, nomeCliente, aoRemarcar }: { readonly negocio: Negocio; readonly nomeCliente: string; readonly aoRemarcar: () => void }) {
  const c = compromissoDaEtapa(negocio);
  if (!c || !PENDENTES.has(c.status)) return null;
  const link = linkGoogleAgenda(c, `${ROTULO_COMPROMISSO[c.tipo]}: ${nomeCliente}`, `${negocio.titulo}. Responsável: ${c.responsavel}.`);
  return (
    <>
      <button type="button" className={ITEM} onClick={aoRemarcar}>Remarcar</button>
      <a className={ITEM} href={link} target="_blank" rel="noreferrer">Adicionar ao Google Agenda</a>
    </>
  );
}

/** Clique fora do menu, ou Esc, fecha o menu (Esc não chega a voltar a tela). */
function useFecharFora(aberto: boolean, fechar: () => void) {
  const caixa = useRef<HTMLDivElement>(null);
  const fecharAtual = useRef(fechar);
  useEffect(() => { fecharAtual.current = fechar; });
  useEffect(() => {
    if (!aberto) return undefined;
    const fora = (e: PointerEvent) => { if (e.target instanceof Node && !caixa.current?.contains(e.target)) fecharAtual.current(); };
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); fecharAtual.current(); } };
    document.addEventListener('pointerdown', fora, true);
    document.addEventListener('keydown', tecla, true);
    return () => { document.removeEventListener('pointerdown', fora, true); document.removeEventListener('keydown', tecla, true); };
  }, [aberto]);
  return caixa;
}

export function MenuCartao({ negocio, nomeCliente, autor }: Props) {
  const [aberto, setAberto] = useState(false);
  const [perdendo, setPerdendo] = useState(false);
  const [remarcando, setRemarcando] = useState(false);
  const [bloqueando, setBloqueando] = useState(false);
  const c = compromissoDaEtapa(negocio);
  const fechar = () => { setAberto(false); setPerdendo(false); };
  const caixa = useFecharFora(aberto, fechar);
  return (
    <div ref={caixa} className="relative">
      <button type="button" aria-label="Mais ações" aria-expanded={aberto} onClick={() => setAberto(!aberto)} className="rounded-md p-0.5 text-texto-suave hover:bg-borda/60">
        <MoreHorizontal size={16} aria-hidden />
      </button>
      {aberto ? (
        <div role="menu" className="absolute right-0 z-20 mt-1 w-max max-w-[16rem] min-w-56 clay rounded-2xl p-1.5">
          <Link className={ITEM} to={`/comercial/negocios/${negocio.id}`}>Abrir negócio e histórico</Link>
          <ItensCompromisso negocio={negocio} nomeCliente={nomeCliente} aoRemarcar={() => { setRemarcando(true); fechar(); }} />
          {negocio.etapa === 'negociacao' ? <button type="button" className={ITEM} onClick={() => { irPara(negocio.id, 'ajustes', autor); fechar(); }}>Cliente pediu ajustes</button> : null}
          {negocio.bloqueio
            ? <button type="button" className={ITEM} onClick={() => { desbloquear(negocio.id, autor); fechar(); }}>Desbloquear card</button>
            : <button type="button" className={ITEM} onClick={() => { setBloqueando(true); fechar(); }}>Bloquear card</button>}
          {negocio.etapa !== 'nutricao' ? <button type="button" className={ITEM} onClick={() => { irPara(negocio.id, 'nutricao', autor); fechar(); }}>Mover para nutrição</button> : null}
          <button type="button" className={`${ITEM} text-erro`} onClick={() => setPerdendo(!perdendo)}>Marcar como perdido</button>
          {perdendo ? MOTIVOS.map((m) => <button key={m} type="button" className={`${ITEM} pl-6 text-xs`} onClick={() => { marcarPerdido(negocio.id, m, autor); fechar(); }}>{m}</button>) : null}
        </div>
      ) : null}
      {bloqueando ? <DialogoBloqueio negocio={negocio} autor={autor} aoFechar={() => setBloqueando(false)} /> : null}
      {remarcando && c ? <DialogoAgendar negocio={negocio} tipo={c.tipo} nomeCliente={nomeCliente} autor={autor} aoFechar={() => setRemarcando(false)} /> : null}
    </div>
  );
}
