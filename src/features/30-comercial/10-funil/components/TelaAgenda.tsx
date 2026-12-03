/**
 * DMC:    FTT-30-10-80-400A
 * Título: Comercial › Agenda › Visitas, briefings e apresentações da semana
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Botao } from '@/components/ui';
import type { Perfil } from '@/features/10-acesso';
import { ROTULO_COMPROMISSO, ROTULO_STATUS } from '../../00-base/etapas';
import { inicioDaSemana, somarDias as somar } from '../../00-base/google-agenda';
import type { Compromisso, Negocio } from '../../00-base/schemas';
import { clienteDe, useComercial } from '../../00-base/store';
import { agoraNaLoja } from '@/lib/formato';

const DIAS_SEMANA = 7;
const NOME_DIA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;
const COR_TIPO: Readonly<Record<Compromisso['tipo'], string>> = { visita: 'border-primaria', briefing: 'border-petroleo', apresentacao: 'border-chumbo' };

interface Item { readonly c: Compromisso; readonly n: Negocio }


export function TelaAgenda({ perfil }: { readonly perfil: Perfil }) {
  const { negocios, clientes } = useComercial();
  const [semana, setSemana] = useState(0);
  const hoje = agoraNaLoja().slice(0, 10);
  const inicio = inicioDaSemana(hoje, semana);
  const fim = somar(inicio, DIAS_SEMANA);
  const minha = perfil.papel === 'vendedor' ? perfil.nome.split(' ')[0] ?? '' : '';
  const itens: Item[] = negocios
    .filter((n) => n.situacao !== 'perdido' && (minha === '' || n.vendedora === minha))
    .flatMap((n) => n.compromissos.filter((c) => c.inicio !== '' && c.inicio >= inicio && c.inicio < fim).map((c) => ({ c, n })))
    .sort((a, b) => a.c.inicio.localeCompare(b.c.inicio));
  const nome = (n: Negocio): string => clienteDe(clientes, n.clienteId)?.nome ?? n.titulo;
  const dias = Array.from({ length: DIAS_SEMANA }, (_, i) => somar(inicio, i));
  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="sr-only">Agenda</h1>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Botao variante="secundario" aria-label="Semana anterior" onClick={() => setSemana(semana - 1)}><ChevronLeft size={16} aria-hidden /></Botao>
          <Botao variante="secundario" onClick={() => setSemana(0)}>Esta semana</Botao>
          <Botao variante="secundario" aria-label="Próxima semana" onClick={() => setSemana(semana + 1)}><ChevronRight size={16} aria-hidden /></Botao>
        </div>
      </header>
      <div className="grid gap-2 md:grid-cols-7">
        {dias.map((d) => <Dia key={d} dia={d} hoje={hoje} itens={itens.filter((i) => i.c.inicio.startsWith(d))} nome={nome} />)}
      </div>
      <p className="flex flex-wrap gap-4 text-xs text-texto-suave">
        {(['visita', 'briefing', 'apresentacao'] as const).map((t) => <span key={t} className={`border-l-4 pl-2 ${COR_TIPO[t]}`}>{ROTULO_COMPROMISSO[t]}</span>)}
      </p>
    </section>
  );
}

function Dia({ dia, hoje, itens, nome }: { readonly dia: string; readonly hoje: string; readonly itens: readonly Item[]; readonly nome: (n: Negocio) => string }) {
  const semana = NOME_DIA[new Date(`${dia}T12:00:00Z`).getUTCDay()] ?? '';
  return (
    <div className={`flex min-h-32 flex-col gap-2 rounded-xl p-2 ${dia === hoje ? 'bg-primaria-suave' : 'bg-borda/35'}`}>
      <h2 className="px-1 text-xs font-semibold">{semana} {dia.slice(8, 10)}/{dia.slice(5, 7)}{dia === hoje ? ' · hoje' : ''}</h2>
      {itens.map(({ c, n }) => (
        <Link key={c.id} to={`/comercial/negocios/${n.id}`} className={`rounded-md border-l-4 bg-superficie p-2 text-xs shadow-sm hover:bg-primaria-suave ${COR_TIPO[c.tipo]} ${c.status === 'cancelado' ? 'line-through opacity-60' : ''}`}>
          <span className="block font-semibold tabular-nums">{c.inicio.slice(11, 16)} {ROTULO_COMPROMISSO[c.tipo]}</span>
          <span className="block">{nome(n)}</span>
          <span className="block text-texto-suave">{c.local} · {c.responsavel} · {ROTULO_STATUS[c.status]}</span>
        </Link>
      ))}
    </div>
  );
}
