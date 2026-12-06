/**
 * DMC:    FTT-40-30-10-400A
 * Título: Pós-venda › Montadores › Ambientes por equipe, agenda e o que cada equipe recebe no dia 5
 * BREX:   FTT-00-00-00-022A
 */
import { Link } from 'react-router-dom';
import { CalendarDays, Wrench } from 'lucide-react';
import { brl, data, horarioDaLoja } from '@/lib/formato';
import { Painel } from '@/components/ui';
import { dia5DoMesSeguinte, MONTAGEM_PCT, valorMontagem } from '../logic';
import { ROTULO_AMBIENTE, type AmbienteObra, type Obra } from '../schemas';
import { useObras } from '../store';
import { AvisoExemplo } from './AvisoExemplo';

interface Tarefa { readonly obra: Obra; readonly a: AmbienteObra }

function porEquipe(obras: readonly Obra[]): ReadonlyMap<string, readonly Tarefa[]> {
  const mapa = new Map<string, Tarefa[]>();
  for (const obra of obras) {
    for (const a of obra.ambientes) {
      if (!a.equipe) continue;
      mapa.set(a.equipe, [...(mapa.get(a.equipe) ?? []), { obra, a }]);
    }
  }
  for (const lista of mapa.values()) lista.sort((x, y) => (x.a.agendadoPara ?? '').localeCompare(y.a.agendadoPara ?? ''));
  return mapa;
}

/** O que a equipe recebe por dia de pagamento (dia 5 seguinte à conclusão de cada ambiente). */
function aReceber(tarefas: readonly Tarefa[]): readonly (readonly [string, number])[] {
  const soma = new Map<string, number>();
  for (const { a } of tarefas) {
    if (!a.concluidoEm) continue;
    const dia = dia5DoMesSeguinte(a.concluidoEm);
    soma.set(dia, (soma.get(dia) ?? 0) + valorMontagem(a));
  }
  return [...soma.entries()].sort(([x], [y]) => x.localeCompare(y));
}

function Equipe({ nome, tarefas, hoje }: { readonly nome: string; readonly tarefas: readonly Tarefa[]; readonly hoje: string }) {
  const pagar = aReceber(tarefas);
  return (
    <Painel titulo={nome} acao={<span className="inline-flex items-center gap-1 text-xs text-texto-suave"><Wrench size={13} aria-hidden /> {tarefas.length} ambientes</span>}>
      <ul className="flex flex-col divide-y divide-borda/60">
        {tarefas.map(({ obra, a }) => (
          <li key={`${obra.id}-${a.nome}`} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <span className="min-w-0">
              <Link to={`/pos-venda/obras/${obra.id}`} className="font-medium hover:text-primaria">{obra.cliente}</Link> · {a.nome}
              <span className="block text-xs text-texto-suave"><CalendarDays size={11} aria-hidden className="inline" /> {a.agendadoPara ? data(a.agendadoPara) : 'sem data'}{a.concluidoEm ? ` · concluído ${data(a.concluidoEm)}` : ''}</span>
            </span>
            <span className="text-xs font-medium text-texto-suave">{ROTULO_AMBIENTE[a.situacao]}</span>
          </li>
        ))}
      </ul>
      {pagar.length > 0 ? (
        <p className="mt-3 rounded-2xl bg-sucesso/10 px-3 py-2 text-xs">
          {pagar.map(([dia, valor]) => <span key={dia} className="block">{dia < hoje ? 'Recebeu' : 'Recebe'} <strong className="tabular-nums">{brl(valor)}</strong> em {data(dia)} ({MONTAGEM_PCT}% da NF dos ambientes concluídos)</span>)}
        </p>
      ) : null}
    </Painel>
  );
}

export function TelaMontadores() {
  const equipes = porEquipe(useObras());
  const hoje = horarioDaLoja().slice(0, 10);
  return (
    <section className="flex flex-col gap-4">
      <AvisoExemplo>Cada ambiente tem a sua equipe. A descarga entra com fotos e a data de conclusão marca o pagamento do dia 5.</AvisoExemplo>
      <div className="grid gap-4 lg:grid-cols-2">
        {[...equipes.entries()].map(([nome, tarefas]) => <Equipe key={nome} nome={nome} tarefas={tarefas} hoje={hoje} />)}
      </div>
    </section>
  );
}
