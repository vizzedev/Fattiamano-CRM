/**
 * DMC:    FTT-30-10-80-400A
 * Título: Comercial › Agenda › Visitas, briefings e apresentações da semana
 * BREX:   FTT-00-00-00-022A
 */
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Botao } from '@/components/ui';
import { ROTULO_COMPROMISSO, ROTULO_STATUS } from '../../00-base/etapas';
import { inicioDaSemana, somarDias as somar } from '../../00-base/google-agenda';
import type { Compromisso, Negocio } from '../../00-base/schemas';
import { lerAgendaDaLoja, type ItemAgenda } from '../../00-base/banco/api';
import { useSincronia } from '../../00-base/banco/sincronia';
import { clienteDe, useComercial } from '../../00-base/store';
import { agoraNaLoja } from '@/lib/formato';

const DIAS_SEMANA = 7;
const NOME_DIA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;
const COR_TIPO: Readonly<Record<Compromisso['tipo'], string>> = { visita: 'border-primaria', briefing: 'border-petroleo', apresentacao: 'border-chumbo' };

/** Compromissos da semana vindos do que a tela já carregou (protótipo, ou banco sem a migração 15). */
function itensLocais(negocios: readonly Negocio[], clientes: Parameters<typeof clienteDe>[0], inicio: string, fim: string): ItemAgenda[] {
  return negocios
    .filter((n) => n.situacao !== 'perdido')
    .flatMap((n) => n.compromissos.filter((c) => c.inicio !== '' && c.inicio >= inicio && c.inicio < fim).map((c): ItemAgenda => ({
      id: c.id, negocioId: n.id, tipo: c.tipo, status: c.status, inicio: c.inicio, local: c.local, responsavel: c.responsavel,
      cliente: clienteDe(clientes, n.clienteId)?.nome ?? n.titulo, vendedora: n.vendedora, aberto: true,
    })))
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
}

/**
 * Pedido de 15/12: todos veem a agenda da loja. Com o banco, ela vem da função agenda_da_loja (todos os
 * compromissos, mesmo de negócios que a pessoa não abre); sem ela, dos negócios já carregados.
 */
function useItensDaSemana(inicio: string, fim: string): readonly ItemAgenda[] {
  const { negocios, clientes } = useComercial();
  const { modo, versao } = useSincronia();
  const daLoja = useQuery({ queryKey: ['agenda-da-loja', inicio, fim, versao], queryFn: () => lerAgendaDaLoja(inicio, fim), enabled: modo === 'banco', retry: false });
  const locais = useMemo(() => itensLocais(negocios, clientes, inicio, fim), [negocios, clientes, inicio, fim]);
  return modo === 'banco' && daLoja.data ? daLoja.data : locais;
}

export function TelaAgenda() {
  const [semana, setSemana] = useState(0);
  const hoje = agoraNaLoja().slice(0, 10);
  const inicio = inicioDaSemana(hoje, semana);
  const fim = somar(inicio, DIAS_SEMANA);
  const itens = useItensDaSemana(inicio, fim);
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
        {dias.map((d) => <Dia key={d} dia={d} hoje={hoje} itens={itens.filter((i) => i.inicio.startsWith(d))} />)}
      </div>
      <p className="flex flex-wrap gap-4 text-xs text-texto-suave">
        {(['visita', 'briefing', 'apresentacao'] as const).map((t) => <span key={t} className={`border-l-4 pl-2 ${COR_TIPO[t]}`}>{ROTULO_COMPROMISSO[t]}</span>)}
      </p>
    </section>
  );
}

function Dia({ dia, hoje, itens }: { readonly dia: string; readonly hoje: string; readonly itens: readonly ItemAgenda[] }) {
  const semana = NOME_DIA[new Date(`${dia}T12:00:00Z`).getUTCDay()] ?? '';
  return (
    <div className={`flex min-h-32 flex-col gap-2 rounded-xl p-2 ${dia === hoje ? 'bg-primaria-suave' : 'bg-borda/35'}`}>
      <h2 className="px-1 text-xs font-semibold">{semana} {dia.slice(8, 10)}/{dia.slice(5, 7)}{dia === hoje ? ' · hoje' : ''}</h2>
      {itens.map((i) => <ItemDoDia key={i.id} i={i} />)}
    </div>
  );
}

/** Um compromisso; leva ao negócio quando a pessoa pode abri-lo. */
function ItemDoDia({ i }: { readonly i: ItemAgenda }) {
  const classe = `block rounded-md border-l-4 bg-superficie p-2 text-xs shadow-sm ${COR_TIPO[i.tipo]} ${i.status === 'cancelado' ? 'line-through opacity-60' : ''}`;
  const corpo = (
    <>
      <span className="block font-semibold tabular-nums">{i.inicio.slice(11, 16)} {ROTULO_COMPROMISSO[i.tipo]}</span>
      <span className="block break-words">{i.cliente}</span>
      <span className="block break-words text-texto-suave">{[i.local, i.responsavel || i.vendedora, ROTULO_STATUS[i.status]].filter(Boolean).join(' · ')}</span>
    </>
  );
  return i.aberto ? <Link to={`/comercial/negocios/${i.negocioId}`} className={`${classe} hover:bg-primaria-suave`}>{corpo}</Link> : <div className={classe} title="Negócio de outra pessoa">{corpo}</div>;
}
