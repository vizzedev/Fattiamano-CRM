/**
 * DMC:    FTT-30-10-85-400A
 * Título: Comercial › Funil › Visão em tabela do pipeline
 * BREX:   FTT-00-00-00-022A
 */
import { Link, useLocation } from 'react-router-dom';
import { Eye, Handshake } from 'lucide-react';
import { usePaginacaoLocal } from '@/lib/usePaginacao';
import { MostrarMais } from '@/components/ui';
import { brl, dataRelativa, agoraNaLoja } from '@/lib/formato';
import { codigoDoNegocio, SLA_ETAPA } from '../../00-base/funis';
import { ROTULO_STATUS, statusDoNegocio } from '../../00-base/etapas';
import { alertaDoNegocio, etapasDoTipo, textoDoAlerta } from '../../00-base/logic';
import { acaoPrincipal } from '../../00-base/proxima-acao';
import { ROTULO_ETAPA, type Cliente, type Etapa, type Negocio } from '../../00-base/schemas';
import { propostaDoNegocio } from '../../30-negociacao/doNegocio';
import { clienteDe, useComercial } from '../../00-base/store';

const TH = 'px-3 py-3 text-left text-[11px] font-semibold tracking-wide text-texto-suave uppercase';
const TD = 'px-3 py-3 align-top';

interface Props {
  readonly negocios: readonly Negocio[];
  readonly clientes: readonly Cliente[];
  readonly mover: (id: string, etapa: Etapa) => void;
  /** Endereço do workspace de cada etapa (o nome da etapa vira link). */
  readonly etapaPara?: ((etapa: Etapa) => string) | undefined;
  /** Para onde o negócio abre; padrão, a tela do negócio. */
  readonly abrir?: ((id: string) => string) | undefined;
}

function CelulaNegocio({ n, abrir }: { readonly n: Negocio; readonly abrir: string }) {
  const { pathname, search } = useLocation();
  return (
    <td className={TD}>
      <p className="font-mono text-[11px] text-texto-suave">{codigoDoNegocio(n)}</p>
      <Link to={abrir} state={{ de: `${pathname}${search}` }} className="font-semibold hover:text-primaria">{n.titulo}</Link>
      <p className="text-xs text-texto-suave">Vendedor(a): {n.vendedora}{n.projetista ? ` · Projetista: ${n.projetista}` : ''}</p>
    </td>
  );
}

function CelulaCliente({ n, cliente }: { readonly n: Negocio; readonly cliente: Cliente | undefined }) {
  return <td className={TD}><p className="font-medium">{cliente?.nome ?? '—'}</p><p className="text-xs text-texto-suave">{cliente?.telefone}</p>{n.arquiteto ? <p className="text-xs text-texto-suave">{n.arquiteto}</p> : null}</td>;
}

function CelulaSituacao({ n, agora }: { readonly n: Negocio; readonly agora: string }) {
  const alerta = alertaDoNegocio(n, agora);
  if (alerta) return <td className={TD}><span className="rounded-full bg-erro/10 px-2 py-0.5 text-xs font-semibold text-erro">{textoDoAlerta(alerta)}</span></td>;
  return <td className={TD}><span className="rounded-full bg-sucesso/15 px-2 py-0.5 text-xs font-semibold text-sucesso">{n.bloqueio ? 'Bloqueado' : 'Em dia'}</span></td>;
}

interface PropsLinha {
  readonly n: Negocio;
  readonly cliente: Cliente | undefined;
  readonly mover: Props['mover'];
  readonly etapaPara: Props['etapaPara'];
  readonly abrir: string;
}

function Linha({ n, cliente, mover, etapaPara, abrir }: PropsLinha) {
  const location = useLocation();
  const agora = agoraNaLoja();
  const acao = acaoPrincipal(n, agora);
  const p = propostaDoNegocio(n, useComercial().config.parametros);
  const valor = n.contrato ? p?.totalCliente : p?.negociado;
  const etapas = etapasDoTipo(n.tipo);
  return (
    <tr className="border-t border-borda">
      <CelulaNegocio n={n} abrir={abrir} />
      <CelulaCliente n={n} cliente={cliente} />
      <td className={TD}><span className="rounded-full border border-primaria/40 px-2 py-0.5 text-[11px] font-semibold text-primaria uppercase">{n.tipo === 'planejados' ? 'Planejados' : 'Soltos'}</span></td>
      <td className={TD}>
        <p className="text-[11px] font-semibold text-texto-suave">{etapas.indexOf(n.etapa) + 1}/{etapas.length} · {SLA_ETAPA[n.etapa]}{etapaPara ? <> · <Link to={etapaPara(n.etapa)} className="text-primaria underline-offset-2 hover:underline">abrir etapa</Link></> : null}</p>
        <select aria-label={`Etapa de ${n.titulo}`} value={n.etapa} onChange={(e) => { const v = etapas.find((x) => x === e.currentTarget.value); if (v) mover(n.id, v); }} className="mt-1 h-9 clay-campo rounded-xl px-2 text-sm">
          {etapas.map((e, i) => <option key={e} value={e}>{i + 1}. {ROTULO_ETAPA[e]}</option>)}
        </select>
        <p className="mt-1 text-xs text-texto-suave">{ROTULO_STATUS[statusDoNegocio(n)]}</p>
      </td>
      <td className={`${TD} font-semibold tabular-nums`}>{valor === undefined ? '—' : brl(valor)}</td>
      <td className={TD}><p className="text-sm">{acao?.rotulo ?? '—'}</p><p className="text-xs text-texto-suave">Desde {dataRelativa(n.etapaDesde)}</p></td>
      <CelulaSituacao n={n} agora={agora} />
      <td className={TD}>
        <div className="flex gap-1">
          <Link to={abrir} state={{ de: `${location.pathname}${location.search}` }} aria-label="Abrir negócio" title="Abrir negócio" className="rounded-md p-1.5 text-texto-suave hover:bg-borda/60"><Eye size={16} aria-hidden /></Link>
          <Link to={`/comercial/negocios/${n.id}/proposta`} aria-label="Mesa de negociação" title="Mesa de negociação" className="rounded-md p-1.5 text-texto-suave hover:bg-borda/60"><Handshake size={16} aria-hidden /></Link>
        </div>
      </td>
    </tr>
  );
}

export function TabelaFunil({ negocios, clientes, mover, etapaPara, abrir }: Props) {
  const { visiveis, restantes, mostrarMais } = usePaginacaoLocal(negocios, 40);
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold tracking-wide uppercase">Visão em tabela do pipeline</h2>
      <p className="text-sm text-texto-suave">Exibindo {negocios.length} {negocios.length === 1 ? 'negócio' : 'negócios'}.</p>
      <div className="overflow-x-auto clay rounded-3xl">
        <table className="w-full min-w-[64rem] text-sm">
          <thead className="bg-borda/25"><tr><th className={TH}>Código e negócio</th><th className={TH}>Cliente e contato</th><th className={TH}>Tipo</th><th className={TH}>Etapa e status</th><th className={TH}>Valor</th><th className={TH}>Próxima ação</th><th className={TH}>Situação</th><th className={TH}>Ações</th></tr></thead>
          <tbody className="cascata">{visiveis.map((n) => <Linha key={n.id} n={n} cliente={clienteDe(clientes, n.clienteId)} mover={mover} etapaPara={etapaPara} abrir={abrir ? abrir(n.id) : `/comercial/negocios/${n.id}`} />)}</tbody>
        </table>
      </div>
      <MostrarMais restantes={restantes} mostrarMais={mostrarMais} />
    </section>
  );
}
