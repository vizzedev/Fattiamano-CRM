/**
 * DMC:    FTT-00-40-10-400A
 * Título: Núcleo › Início › Relógio de Campo Grande com a data e o próximo feriado
 * BREX:   FTT-00-00-00-022A
 */
import { useEffect, useState } from 'react';
import { PartyPopper } from 'lucide-react';
import { FUSO, hojeEmCampoGrande } from '../calendario';
import { proximoFeriado, ROTULO_ESFERA } from '../feriados';

const HORA = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit' });
const SEGUNDOS = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, second: '2-digit' });
const DATA = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const DATA_CURTA = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', weekday: 'short', day: '2-digit', month: '2-digit' });

function useAgora(): Date {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setAgora(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return agora;
}

function diasAte(hoje: string, data: string): number {
  return Math.round((Date.parse(`${data}T00:00:00Z`) - Date.parse(`${hoje}T00:00:00Z`)) / 86_400_000);
}

function textoDias(n: number): string {
  if (n === 0) return 'hoje';
  return n === 1 ? 'amanhã' : `em ${n} dias`;
}

export function Relogio() {
  const agora = useAgora();
  const hoje = hojeEmCampoGrande(agora);
  const proximo = proximoFeriado(hoje);
  return (
    <section aria-label="Relógio" className="clay-primario flex flex-col justify-between gap-4 rounded-[2rem] p-6 text-white">
      <div>
        <p className="text-[11px] font-semibold tracking-wider text-white/75 uppercase">Campo Grande, MS</p>
        <p className="mt-1 flex items-baseline gap-1 font-semibold tabular-nums" aria-live="off">
          <time dateTime={agora.toISOString()} className="text-6xl leading-none tracking-tight">{HORA.format(agora)}</time>
          <span className="text-xl text-white/70">{SEGUNDOS.format(agora).padStart(2, '0')}</span>
        </p>
        <p className="mt-2 text-sm first-letter:uppercase">{DATA.format(agora)}</p>
      </div>
      {proximo ? (
        <p className="flex items-start gap-2 rounded-2xl bg-white/15 px-3 py-2 text-sm shadow-[inset_0_1px_2px_rgb(255_255_255/0.25)]">
          <PartyPopper size={16} aria-hidden className="mt-0.5 shrink-0" />
          <span>
            Próximo feriado <strong>{textoDias(diasAte(hoje, proximo.data))}</strong>: {proximo.nome}
            <span className="block text-xs text-white/75">{DATA_CURTA.format(new Date(`${proximo.data}T00:00:00Z`))} · {ROTULO_ESFERA[proximo.esfera]}</span>
          </span>
        </p>
      ) : null}
    </section>
  );
}
