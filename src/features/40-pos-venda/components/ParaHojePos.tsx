/**
 * DMC:    FTT-40-10-50-400A
 * Título: Pós-venda › Funil › Linha "Para fazer hoje" (recolhida; abre no clique), como no funil comercial
 * BREX:   FTT-00-00-00-022A
 */
import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { parada } from '../logic';
import { PROXIMO_PASSO_POS, type Obra } from '../schemas';
import { quemCuida } from './situacao';

const MAX_VISIVEIS = 8;

interface Tarefa { readonly obra: Obra; readonly texto: string; readonly urgente: boolean }

function tarefas(obras: readonly Obra[]): readonly Tarefa[] {
  return obras.flatMap((o) => {
    const passo = PROXIMO_PASSO_POS[o.etapa];
    if (!passo) return [];
    const urgente = parada(o);
    return [{ obra: o, urgente, texto: urgente ? `${passo} · parada há ${o.diasNaEtapa} dias` : passo }];
  }).sort((a, b) => Number(b.urgente) - Number(a.urgente));
}

function textoDaLinha(total: number, urgentes: number): string {
  if (total === 0) return 'Nada pendente para hoje';
  const base = `Abra para ver o que precisa ser feito hoje · ${total} ${total === 1 ? 'tarefa' : 'tarefas'}`;
  return urgentes > 0 ? `${base}, ${urgentes} ${urgentes === 1 ? 'urgente' : 'urgentes'}` : base;
}

export function ParaHojePos({ obras }: { readonly obras: readonly Obra[] }) {
  const [aberto, setAberto] = useState(false);
  const idLista = useId();
  const lista = tarefas(obras);
  const urgentes = lista.filter((t) => t.urgente).length;
  const vazio = lista.length === 0;
  return (
    <section aria-label="Para fazer hoje" className="border-b border-borda/70">
      <button type="button" disabled={vazio} aria-expanded={aberto} aria-controls={idLista} onClick={() => setAberto(!aberto)}
        className="group flex w-full items-center gap-2 py-1.5 text-left text-xs text-texto-suave transition-colors hover:text-texto disabled:cursor-default disabled:hover:text-texto-suave">
        <span aria-hidden className={`h-1.5 w-1.5 shrink-0 rounded-full ${urgentes > 0 ? 'bg-erro' : vazio ? 'bg-borda' : 'bg-primaria'}`} />
        <span className="min-w-0 flex-1 truncate">{aberto ? 'Para fazer hoje' : textoDaLinha(lista.length, urgentes)}</span>
        {vazio ? null : <ChevronDown size={14} aria-hidden className={`shrink-0 transition-transform duration-300 ${aberto ? 'rotate-180' : ''}`} />}
      </button>
      <div id={idLista} className="recolhivel" data-aberto={aberto ? '' : undefined}>
        <div>
          <ul className="grid gap-x-6 gap-y-1 pt-1 pb-3 sm:grid-cols-2" inert={!aberto}>
            {lista.slice(0, MAX_VISIVEIS).map((t) => (
              <li key={t.obra.id}>
                <Link to={`/pos-venda/obras/${t.obra.id}`} className={`text-sm hover:underline ${t.urgente ? 'text-erro' : ''}`}>
                  {t.texto}: <span className="font-medium">{t.obra.cliente}</span><span className="text-texto-suave"> · {quemCuida(t.obra)}</span>
                </Link>
              </li>
            ))}
            {lista.length > MAX_VISIVEIS ? <li className="text-xs text-texto-suave">E mais {lista.length - MAX_VISIVEIS}.</li> : null}
          </ul>
        </div>
      </div>
    </section>
  );
}
