/**
 * DMC:    FTT-30-70-80-400A
 * Título: Comercial › Gestão › Rotina & Tarefas (fila do dia, travados e pauta da reunião comercial)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Painel } from '@/components/ui';
import type { Perfil } from '@/features/10-acesso';
import { data } from '@/lib/formato';
import { responsavelDaEtapa } from '../../00-base/etapas';
import { codigoDoNegocio } from '../../00-base/funis';
import { acaoPrincipal } from '../../00-base/proxima-acao';
import { ROTULO_ETAPA, type Negocio } from '../../00-base/schemas';
import { useComercial } from '../../00-base/store';
import { montarRotina, pautaDaReuniao, type Fila, type ItemRotina } from '../rotina';

type Filtro = 'todas' | Exclude<Fila, 'depois'>;

const FILTROS: readonly (readonly [Filtro, string])[] = [['todas', 'Fila do dia'], ['vencidas', 'Vencidas'], ['hoje', 'Vencendo hoje'], ['proximos', 'Próximos 3 dias']];
const COR_FILA: Readonly<Record<Fila, string>> = { vencidas: 'text-erro', hoje: 'text-alerta', proximos: 'text-petroleo', depois: 'text-texto-suave' };

function Indicador({ rotulo, valor, cor = '' }: { readonly rotulo: string; readonly valor: number; readonly cor?: string }) {
  return <div className="rounded-xl border border-borda bg-superficie p-3"><p className="text-[11px] font-semibold tracking-wide text-texto-suave uppercase">{rotulo}</p><p className={`text-2xl font-semibold ${cor}`}>{valor}</p></div>;
}

function Item({ i, nome, quem }: { readonly i: ItemRotina; readonly nome: string; readonly quem: string }) {
  const acao = acaoPrincipal(i.negocio, new Date().toISOString());
  return (
    <li>
      <Link to={`/comercial/negocios/${i.negocio.id}`} className="block rounded-lg border border-borda p-3 hover:border-primaria">
        <p className="flex justify-between gap-2 text-sm font-semibold">{nome}<span className="font-mono text-[11px] font-normal text-texto-suave">{codigoDoNegocio(i.negocio)}</span></p>
        <p className="text-sm">{acao?.rotulo ?? 'Definir a próxima ação'}</p>
        <p className="mt-1 flex justify-between gap-2 text-xs text-texto-suave"><span>Responsável: <strong className="text-texto">{quem || 'a definir'}</strong> · {ROTULO_ETAPA[i.negocio.etapa]}</span><span className={`font-semibold ${COR_FILA[i.fila]}`}>{data(i.prazo)}</span></p>
      </Link>
    </li>
  );
}

function Pauta({ titulo, lista, nome, nota }: { readonly titulo: string; readonly lista: readonly Negocio[]; readonly nome: (n: Negocio) => string; readonly nota: string }) {
  return (
    <div className="rounded-xl border border-borda p-3">
      <p className="text-[11px] font-semibold tracking-wide text-texto-suave uppercase">{titulo}</p>
      <p className="text-lg font-semibold">{lista.length}</p>
      <ul className="mt-1 text-xs text-texto-suave">{lista.slice(0, 4).map((n) => <li key={n.id}>• <Link className="hover:underline" to={`/comercial/negocios/${n.id}`}>{nome(n)}</Link></li>)}</ul>
      <p className="mt-2 text-xs text-texto-suave">{nota}</p>
    </div>
  );
}

export function TelaRotina({ perfil }: { readonly perfil: Perfil }) {
  const { negocios, clientes, config } = useComercial();
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const minha = perfil.papel === 'vendedor' || perfil.papel === 'projetista' ? perfil.nome.split(' ')[0] ?? '' : '';
  const meus = negocios.filter((n) => minha === '' || n.vendedora === minha || n.projetista === minha);
  const r = montarRotina(meus, new Date().toISOString());
  const pauta = pautaDaReuniao(meus);
  const nome = (n: Negocio): string => clientes.find((c) => c.id === n.clienteId)?.nome ?? n.titulo;
  const visiveis = r.itens.filter((i) => (filtro === 'todas' ? i.fila !== 'depois' : i.fila === filtro));
  return (
    <section className="flex flex-col gap-4">
      <Painel>
        <h1 className="text-sm font-semibold tracking-wide uppercase">Rotina comercial e fila do dia</h1>
        <p className="text-sm text-texto-suave">Nenhum negócio aberto fica sem próxima ação, data e responsável.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {FILTROS.map(([f, rotulo]) => (
            <button key={f} type="button" aria-pressed={filtro === f} onClick={() => setFiltro(f)} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${filtro === f ? 'bg-primaria text-white' : 'bg-borda/40 text-texto hover:bg-borda/70'}`}>
              {rotulo}{f === 'todas' ? '' : ` (${r.contagem[f]})`}
            </button>
          ))}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Indicador rotulo="Vencidas" valor={r.contagem.vencidas} cor="text-erro" />
          <Indicador rotulo="Vencem hoje" valor={r.contagem.hoje} cor="text-alerta" />
          <Indicador rotulo="Próximos 3 dias" valor={r.contagem.proximos} />
          <Indicador rotulo="Itens travados" valor={r.travados.length} cor="text-alerta" />
        </div>
      </Painel>
      <div className="grid gap-4 lg:grid-cols-2">
        <Painel titulo={`Ações por prazo (${visiveis.length})`}>
          {visiveis.length === 0 ? <p className="text-sm text-texto-suave">Nada nesta fila.</p> : null}
          <ul className="flex flex-col gap-2">{visiveis.map((i) => <Item key={i.negocio.id} i={i} nome={nome(i.negocio)} quem={responsavelDaEtapa(i.negocio, config.responsaveis).nome} />)}</ul>
        </Painel>
        <Painel titulo={`Itens com bloqueio (${r.travados.length})`}>
          {r.travados.length === 0 ? <p className="text-sm text-texto-suave">Nenhum card bloqueado.</p> : null}
          <ul className="flex flex-col gap-2">
            {r.travados.map((n) => (
              <li key={n.id}>
                <Link to={`/comercial/negocios/${n.id}`} className="block rounded-lg border border-alerta/40 bg-alerta/5 p-3 hover:border-alerta">
                  <p className="flex justify-between gap-2 text-sm font-semibold">{nome(n)}<span className="flex items-center gap-1 rounded-md bg-alerta/15 px-1.5 text-[11px] text-alerta"><Lock size={11} aria-hidden /> {n.bloqueio?.motivo}</span></p>
                  <p className="text-sm text-alerta">Próxima ação: {n.bloqueio?.proximaAcao || 'não informada'}</p>
                  <p className="text-xs text-texto-suave">Previsão: {n.bloqueio ? data(n.bloqueio.previsao) : ''}</p>
                </Link>
              </li>
            ))}
          </ul>
        </Painel>
      </div>
      <Painel titulo="Pauta da reunião comercial">
        <div className="grid gap-3 md:grid-cols-3">
          <Pauta titulo="Leads sem primeiro contato" lista={pauta.leadsSemContato} nome={nome} nota="Fazer o primeiro contato no mesmo dia." />
          <Pauta titulo="Propostas sem retorno" lista={pauta.semRetorno} nome={nome} nota="Combinar quem liga e quando." />
          <Pauta titulo="Contratos a emitir" lista={pauta.contratosAEmitir} nome={nome} nota="Desconto liberado: emitir o contrato." />
        </div>
      </Painel>
    </section>
  );
}
