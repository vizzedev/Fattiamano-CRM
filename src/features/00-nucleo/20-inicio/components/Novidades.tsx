/**
 * DMC:    FTT-00-40-40-400A
 * Título: Núcleo › Início › Notificações com as atualizações do app
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Bell, Sparkles } from 'lucide-react';
import { naoVistas, NOVIDADES } from '../novidades';

const CHAVE = 'ftt-novidade-vista';
const VISIVEIS = 3;
const DATA = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', day: '2-digit', month: 'short' });

function lerVista(): string | null {
  try { return localStorage.getItem(CHAVE); } catch { return null; }
}

export function Novidades() {
  const [vista, setVista] = useState(lerVista);
  const [todas, setTodas] = useState(false);
  const novas = naoVistas(NOVIDADES, vista);
  const marcar = () => {
    const id = NOVIDADES[0]?.id ?? null;
    try { if (id) localStorage.setItem(CHAVE, id); } catch { /* sem armazenamento: só não lembra */ }
    setVista(id);
  };
  return (
    <section aria-label="Atualizações do app" className="clay flex flex-col gap-3 rounded-[2rem] p-5">
      <header className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold">
          <Bell size={18} aria-hidden className="text-primaria" /> Atualizações
          {novas > 0 ? <span className="clay-primario rounded-full px-2 py-0.5 text-[11px] whitespace-nowrap text-white">{novas} nova{novas > 1 ? 's' : ''}</span> : null}
        </h2>
        {novas > 0 ? <button type="button" onClick={marcar} className="text-xs font-medium whitespace-nowrap text-texto-suave hover:text-primaria">Marcar como vistas</button> : null}
      </header>
      <ol className="grid gap-4 md:grid-cols-3">
        {NOVIDADES.slice(0, todas ? NOVIDADES.length : VISIVEIS).map((n, i) => (
          <li key={n.id} className="flex gap-3">
            <span aria-hidden className={`mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${i < novas ? 'clay-primario text-white' : 'clay-afundado text-texto-suave'}`}><Sparkles size={13} /></span>
            <div className="min-w-0">
              <p className="text-sm font-semibold">{n.titulo} <span className="font-normal text-texto-suave">· {DATA.format(new Date(`${n.data}T00:00:00Z`))}</span></p>
              <ul className="mt-0.5 list-disc pl-4 text-xs text-texto-suave">{n.itens.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
          </li>
        ))}
      </ol>
      {NOVIDADES.length > VISIVEIS ? (
        <button type="button" onClick={() => setTodas(!todas)} className="self-start text-xs font-medium text-primaria hover:underline">
          {todas ? 'Mostrar menos' : `Ver todas (${NOVIDADES.length})`}
        </button>
      ) : null}
    </section>
  );
}
