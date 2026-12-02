/**
 * DMC:    FTT-30-10-10-400A
 * Título: Comercial › Funil › Cartão do negócio
 * BREX:   FTT-00-00-00-022A
 */
import { Link } from 'react-router-dom';
import { CalendarDays, Lock, UserRound } from 'lucide-react';
import { brlCurto, dataRelativa } from '@/lib/formato';
import { compromissoDaEtapa, PENDENTES, responsavelDaEtapa, textoResponsavel } from '../../00-base/etapas';
import { alertaDoNegocio, textoDoAlerta } from '../../00-base/logic';
import { acaoPrincipal } from '../../00-base/proxima-acao';
import type { Bloqueio, Cliente, Negocio } from '../../00-base/schemas';
import { useComercial } from '../../00-base/store';
import { propostaDoNegocio } from '../../30-negociacao/doNegocio';
import { BotaoAcao } from './BotaoAcao';
import { MenuCartao } from './MenuCartao';
import { SeletorStatus } from './SeletorStatus';

/** Prazo da etapa, quando ela tem um (projeto ou nutrição). */
function textoDePrazo(n: Negocio): string | null {
  if (n.etapa === 'projeto' && n.prazoProjeto) return `Entrega ${dataRelativa(n.prazoProjeto)}`;
  return n.etapa === 'nutricao' && n.retomarEm ? `Retomar ${dataRelativa(n.retomarEm)}` : null;
}

/** Linha de apoio: data do compromisso, prazo da etapa ou valor. */
function Detalhe({ negocio }: { readonly negocio: Negocio }) {
  const c = compromissoDaEtapa(negocio);
  if (c && c.inicio !== '' && PENDENTES.has(c.status)) {
    return <><CalendarDays size={12} aria-hidden /> {dataRelativa(c.inicio)} às {c.inicio.slice(11, 16)} · {c.local}</>;
  }
  const prazo = textoDePrazo(negocio);
  if (prazo) return <>{prazo}</>;
  const valor = propostaDoNegocio(negocio)?.negociado;
  return <>{valor === undefined ? negocio.titulo : `${brlCurto(valor)} · R${negocio.versaoProjeto}`}</>;
}

function FaixaBloqueio({ b }: { readonly b: Bloqueio }) {
  return (
    <div className="mt-1.5 rounded-md bg-chumbo/8 px-2 py-1 text-xs">
      <p className="flex items-center gap-1 font-semibold"><Lock size={12} aria-hidden /> {b.motivo}</p>
      <p className="text-texto-suave">Previsão {dataRelativa(b.previsao)}{b.proximaAcao ? ` · ${b.proximaAcao}` : ''}</p>
    </div>
  );
}

function borda(bloqueado: boolean, alerta: boolean): string {
  if (alerta) return 'border-erro/60 ring-1 ring-erro/30';
  return bloqueado ? 'border-dashed border-chumbo/50' : 'border-borda';
}

export function CartaoNegocio({ negocio, cliente, autor }: { readonly negocio: Negocio; readonly cliente: Cliente | undefined; readonly autor: string }) {
  const agora = new Date().toISOString();
  const alerta = alertaDoNegocio(negocio, agora);
  const acao = acaoPrincipal(negocio, agora);
  const nome = cliente?.nome ?? negocio.titulo;
  const resp = responsavelDaEtapa(negocio, useComercial().config.responsaveis);
  const quem = compromissoDaEtapa(negocio)?.responsavel || resp.nome;
  return (
    <article
      draggable
      onDragStart={(e) => e.dataTransfer.setData('text/plain', negocio.id)}
      className={`rounded-lg border bg-superficie p-3 shadow-[0_1px_0_rgba(0,0,0,0.03)] ${borda(negocio.bloqueio !== undefined, alerta !== null)}`}
    >
      <div className="flex items-center justify-between gap-2">
        <SeletorStatus negocio={negocio} nomeCliente={nome} autor={autor} />
        <MenuCartao negocio={negocio} nomeCliente={nome} autor={autor} />
      </div>
      <Link to={`/comercial/negocios/${negocio.id}`} className="mt-1.5 block text-sm font-semibold leading-snug hover:text-primaria">{nome}</Link>
      <p className="mt-0.5 flex items-center gap-1 text-xs text-texto-suave"><Detalhe negocio={negocio} /></p>
      <p className={`mt-0.5 flex items-center gap-1 text-xs ${quem ? 'text-texto-suave' : 'font-medium text-alerta'}`}><UserRound size={12} aria-hidden /> {textoResponsavel({ ...resp, nome: quem })}</p>
      {negocio.bloqueio ? <FaixaBloqueio b={negocio.bloqueio} /> : null}
      {alerta ? <p className="mt-1.5 text-xs font-semibold text-erro">{textoDoAlerta(alerta)}</p> : null}
      {acao ? <BotaoAcao negocio={negocio} acao={acao} nomeCliente={nome} autor={autor} /> : null}
    </article>
  );
}
