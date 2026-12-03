/**
 * DMC:    FTT-00-40-11-400A
 * Título: Núcleo › Início › Calendário do mês com feriados nacionais, de MS e de Campo Grande
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DIAS_SEMANA, hojeEmCampoGrande, mesVizinho, NOMES_MES, semanasDoMes } from '../calendario';
import { feriadosDoMes, ROTULO_ESFERA, type Esfera, type Feriado } from '../feriados';

const COR_ESFERA: Readonly<Record<Esfera, string>> = {
  nacional: 'bg-primaria text-white',
  estadual: 'bg-petroleo text-white',
  municipal: 'bg-[var(--clay-lilas-forte)] text-texto',
  facultativo: 'bg-[var(--clay-pessego-forte)] text-texto',
};
const PONTO_ESFERA: Readonly<Record<Esfera, string>> = {
  nacional: 'bg-primaria', estadual: 'bg-petroleo', municipal: 'bg-[var(--clay-lilas-forte)]', facultativo: 'bg-[var(--clay-pessego-forte)]',
};

function Dia({ data, hoje, feriado }: { readonly data: string | null; readonly hoje: string; readonly feriado: Feriado | undefined }) {
  if (!data) return <span aria-hidden />;
  const eHoje = data === hoje;
  const cor = feriado ? COR_ESFERA[feriado.esfera] : 'text-texto';
  return (
    <span
      title={feriado ? `${feriado.nome} · ${ROTULO_ESFERA[feriado.esfera]}` : undefined}
      aria-current={eHoje ? 'date' : undefined}
      className={`mx-auto flex aspect-square w-full max-w-11 items-center justify-center rounded-full text-sm tabular-nums ${cor} ${eHoje ? 'font-bold ring-2 ring-texto ring-offset-2 ring-offset-superficie' : ''}`}
    >
      {Number(data.slice(8))}
    </span>
  );
}

function Legenda({ feriados }: { readonly feriados: readonly Feriado[] }) {
  if (feriados.length === 0) return <p className="text-xs text-texto-suave">Nenhum feriado neste mês.</p>;
  return (
    <ul className="flex flex-col gap-1.5">
      {feriados.map((f) => (
        <li key={`${f.data}-${f.nome}`} className="flex items-center gap-2 text-xs">
          <span aria-hidden className={`h-2.5 w-2.5 shrink-0 rounded-full ${PONTO_ESFERA[f.esfera]}`} />
          <span className="w-6 font-semibold tabular-nums">{f.data.slice(8)}</span>
          <span className="min-w-0 flex-1 truncate">{f.nome}</span>
          <span className="text-texto-suave">{ROTULO_ESFERA[f.esfera]}</span>
        </li>
      ))}
    </ul>
  );
}

export function Calendario() {
  const hoje = hojeEmCampoGrande(new Date());
  const [[ano, mes], setMes] = useState<readonly [number, number]>([Number(hoje.slice(0, 4)), Number(hoje.slice(5, 7))]);
  const feriados = feriadosDoMes(ano, mes);
  const BOTAO = 'clay rounded-full p-1.5 text-texto-suave hover:text-primaria';
  return (
    <section aria-label="Calendário" className="clay flex flex-col gap-3 rounded-[2rem] p-5">
      <header className="flex items-center justify-between">
        <button type="button" className={BOTAO} aria-label="Mês anterior" onClick={() => setMes(mesVizinho(ano, mes, -1))}><ChevronLeft size={16} aria-hidden /></button>
        <h2 className="font-semibold">{NOMES_MES[mes - 1]} de {ano}</h2>
        <button type="button" className={BOTAO} aria-label="Próximo mês" onClick={() => setMes(mesVizinho(ano, mes, 1))}><ChevronRight size={16} aria-hidden /></button>
      </header>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-texto-suave">
        {DIAS_SEMANA.map((d, i) => <span key={i}>{d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {semanasDoMes(ano, mes).flat().map((d, i) => <Dia key={d ?? `v${i}`} data={d} hoje={hoje} feriado={feriados.find((f) => f.data === d)} />)}
      </div>
      <Legenda feriados={feriados} />
    </section>
  );
}
