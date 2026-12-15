/**
 * DMC:    FTT-00-50-00-400A
 * Título: Núcleo › Avisos do sino › Sino no topo com os avisos pessoais (convites e quem entrou em qual negócio)
 * BREX:   FTT-00-00-00-022A
 */
import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { carregarNotificacoes, marcarLidas, quando, type Notificacao } from '../notificacoes';

const CHAVE = ['notificacoes'];
/** De quanto em quanto tempo o sino pergunta se chegou aviso novo. */
const INTERVALO_MS = 60_000;

function useFechaFora(aberto: boolean, fechar: () => void) {
  const caixa = useRef<HTMLDivElement>(null);
  const atual = useRef(fechar);
  useEffect(() => { atual.current = fechar; });
  useEffect(() => {
    if (!aberto) return undefined;
    const fora = (e: PointerEvent) => { if (e.target instanceof Node && !caixa.current?.contains(e.target)) atual.current(); };
    document.addEventListener('pointerdown', fora, true);
    return () => document.removeEventListener('pointerdown', fora, true);
  }, [aberto]);
  return caixa;
}

function Item({ n, abrir }: { readonly n: Notificacao; readonly abrir: (n: Notificacao) => void }) {
  return (
    <li>
      <button type="button" onClick={() => abrir(n)} className={`flex w-full items-start gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-primaria-suave ${n.lida ? 'text-texto-suave' : ''}`}>
        <span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.lida ? 'bg-transparent' : 'bg-primaria'}`} />
        <span className="min-w-0 flex-1"><span className="block break-words">{n.texto}</span><span className="text-xs text-texto-suave">{quando(n.created_at)}</span></span>
      </button>
    </li>
  );
}

export function Sino() {
  const [aberto, setAberto] = useState(false);
  const id = useId();
  const navegar = useNavigate();
  const cliente = useQueryClient();
  const { data = [] } = useQuery({ queryKey: CHAVE, queryFn: carregarNotificacoes, refetchInterval: INTERVALO_MS });
  const ler = useMutation({ mutationFn: marcarLidas, onSettled: () => void cliente.invalidateQueries({ queryKey: CHAVE }) });
  const caixa = useFechaFora(aberto, () => setAberto(false));
  const novas = data.filter((n) => !n.lida);
  function abrir(n: Notificacao) {
    if (!n.lida) ler.mutate([n.id]);
    setAberto(false);
    if (n.link.startsWith('/')) void navegar(n.link);
  }
  return (
    <div ref={caixa} className="relative" onKeyDown={(e) => { if (e.key === 'Escape') setAberto(false); }}>
      <button type="button" aria-expanded={aberto} aria-controls={id} onClick={() => setAberto(!aberto)}
        aria-label={novas.length > 0 ? `Avisos: ${novas.length} novo${novas.length > 1 ? 's' : ''}` : 'Avisos'} title="Avisos"
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-texto-suave hover:bg-fundo hover:text-texto">
        <Bell size={18} aria-hidden />
        {novas.length > 0 ? <span aria-hidden className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primaria px-1 text-[10px] font-semibold text-white tabular-nums">{novas.length > 9 ? '9+' : novas.length}</span> : null}
      </button>
      {aberto ? (
        <div id={id} role="dialog" aria-label="Avisos" className="menu-surgir clay absolute top-full right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl p-1.5" data-lenis-prevent>
          <div className="flex items-center justify-between gap-2 px-3 pt-1.5 pb-1">
            <p className="text-sm font-semibold">Avisos</p>
            {novas.length > 0 ? <button type="button" onClick={() => ler.mutate(novas.map((n) => n.id))} className="text-xs font-medium text-primaria hover:underline">Marcar todos como lidos</button> : null}
          </div>
          {data.length === 0 ? <p className="px-3 py-3 text-sm text-texto-suave">Nenhum aviso por enquanto.</p> : <ul className="max-h-80 overflow-y-auto">{data.map((n) => <Item key={n.id} n={n} abrir={abrir} />)}</ul>}
        </div>
      ) : null}
    </div>
  );
}
