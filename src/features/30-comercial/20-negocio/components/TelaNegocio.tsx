/**
 * DMC:    FTT-30-20-00-400A
 * Título: Comercial › Negócio › Tela do negócio
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Botao, Etiqueta } from '@/components/ui';
import { pode, type Perfil } from '@/features/10-acesso';
import { checarMudancaDeEtapa } from '../../00-base/logic';
import { acaoPrincipal } from '../../00-base/proxima-acao';
import { BotaoAcao } from '../../10-funil/components/BotaoAcao';
import { ETAPAS_PLANEJADOS, ROTULO_ETAPA, type Etapa, type Negocio } from '../../00-base/schemas';
import { irPara } from '../../00-base/acoes-agenda';
import { marcarPerdido } from '../../00-base/acoes-negocio';
import { clienteDe, useComercial } from '../../00-base/store';
import { AvisoSoLeitura, SoLeitura } from '../../00-base/components/SoLeitura';
import { PedidoNoNegocio } from '../../80-fila/components/PedidoNoNegocio';
import { BarraEtapas } from './BarraEtapas';
import { Destaques } from './Destaques';
import { SeletorStatus } from '../../10-funil/components/SeletorStatus';
import { codigoDoNegocio } from '../../00-base/funis';
import { Historico } from './Historico';
import { ResumoLateral } from './ResumoLateral';
import { agoraNaLoja } from '@/lib/formato';
import { avisoDeOutro, useAlteraNegocio } from '../../00-base/edicao';
import { ConviteNoNegocio, EquipeDoNegocio } from './EquipeDoNegocio';

const MOTIVOS = ['Preço', 'Prazo', 'Fechou com concorrente', 'Desistiu da obra', 'Sem retorno'] as const;

/** "← Funil" volta para de onde a pessoa veio (Funil com filtros, ou o workspace da etapa). */
function origemDaVolta(estado: unknown): { readonly para: string; readonly rotulo: string } {
  const de: unknown = typeof estado === 'object' && estado !== null ? Reflect.get(estado, 'de') : undefined;
  if (typeof de !== 'string' || !de.startsWith('/comercial')) return { para: '/comercial', rotulo: 'Funil' };
  const etapa = /^\/comercial\/etapa\/([a-z]+)/.exec(de)?.[1];
  const rotulo = etapa ? ETAPAS_PLANEJADOS.find((e) => e === etapa) : undefined;
  return { para: de, rotulo: rotulo ? ROTULO_ETAPA[rotulo] : 'Funil' };
}

function ConfirmarEtapa({ n, etapa, aoConfirmar, aoCancelar }: { readonly n: Negocio; readonly etapa: Etapa; readonly aoConfirmar: () => void; readonly aoCancelar: () => void }) {
  return (
    <div role="alertdialog" aria-label="Confirmar mudança de etapa" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-alerta/10 p-3 text-sm">
      <p>Mover de <strong>{ROTULO_ETAPA[n.etapa]}</strong> para <strong>{ROTULO_ETAPA[etapa]}</strong>? O que estiver pendente na etapa atual fica para trás.</p>
      <span className="flex gap-2">
        <Botao variante="secundario" className="h-9" onClick={aoCancelar}>Cancelar</Botao>
        <Botao className="h-9" onClick={aoConfirmar}>Mover</Botao>
      </span>
    </div>
  );
}

/** Nome grande; tipo, etapa e código como linha de apoio; status e próximo passo à mão. */
function Cabecalho({ negocio, nome, autor, aoPerder }: { readonly negocio: Negocio; readonly nome: string; readonly autor: string; readonly aoPerder: () => void }) {
  const aberto = negocio.situacao === 'aberto';
  const acao = aberto ? acaoPrincipal(negocio, agoraNaLoja()) : null;
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-texto-suave">
          <Etiqueta tom={negocio.tipo === 'planejados' ? 'primaria' : 'petroleo'}>{negocio.tipo === 'planejados' ? 'Planejados' : 'Móveis soltos'}</Etiqueta>
          <span>{ROTULO_ETAPA[negocio.etapa]}</span>
          <span aria-hidden>·</span>
          <span className="font-mono">{codigoDoNegocio(negocio)}</span>
          {negocio.situacao === 'ganho' ? <Etiqueta tom="sucesso">Ganho</Etiqueta> : null}
          {negocio.situacao === 'perdido' ? <Etiqueta tom="erro">Perdido: {negocio.motivoPerda}</Etiqueta> : null}
        </p>
        <h1 className="mt-2 text-3xl leading-tight font-semibold tracking-[-0.02em] text-balance">{nome}</h1>
        <div className="mt-2.5"><SeletorStatus negocio={negocio} nomeCliente={nome} autor={autor} /></div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {aberto ? <Botao variante="fantasma" className="text-texto-suave" onClick={aoPerder}>Marcar como perdido</Botao> : null}
        {acao ? <div className="w-64 [&>button]:mt-0"><BotaoAcao negocio={negocio} acao={acao} nomeCliente={nome} autor={autor} /></div> : null}
      </div>
    </header>
  );
}

/** Altera quem edita o funil e, se for vendedor, só nos negócios dele. */
const editaONegocio = (perfil: Perfil, seu: boolean): boolean => pode(perfil, 'funil', true) && seu;

export function TelaNegocio({ perfil }: { readonly perfil: Perfil }) {
  const { id } = useParams();
  const volta = origemDaVolta(useLocation().state);
  const { negocios, clientes } = useComercial();
  const [aviso, setAviso] = useState('');
  const [perdendo, setPerdendo] = useState(false);
  const [destino, setDestino] = useState<Etapa | null>(null);
  const altera = useAlteraNegocio();
  const negocio = negocios.find((n) => n.id === id);
  if (!negocio) return <p className="text-texto-suave">Negócio não encontrado. <Link className="text-primaria underline" to="/comercial">Voltar ao funil</Link></p>;
  const cliente = clienteDe(clientes, negocio.clienteId);

  function escolher(etapa: Etapa) {
    if (!negocio || etapa === negocio.etapa) { setDestino(null); return; }
    const motivo = checarMudancaDeEtapa(negocio, etapa, perfil.papel);
    setAviso(motivo);
    setDestino(motivo ? null : etapa);
  }
  const nome = cliente?.nome ?? negocio.titulo;
  const edita = editaONegocio(perfil, altera(negocio));

  return (
    <section className="flex w-full flex-col gap-5">
      <Link to={volta.para} className="flex items-center gap-1 text-sm text-texto-suave hover:text-texto"><ArrowLeft size={14} aria-hidden /> {volta.rotulo}</Link>
      {edita ? null : <AvisoSoLeitura texto={altera(negocio) ? 'Seu perfil só vê este negócio: dá para consultar tudo, mas não mudar etapa, status ou dados.' : avisoDeOutro(negocio)} />}
      <PedidoNoNegocio negocio={negocio} perfil={perfil} />
      <ConviteNoNegocio negocio={negocio} perfil={perfil} />
      <SoLeitura editar={edita}>
      <Cabecalho negocio={negocio} nome={nome} autor={perfil.nome} aoPerder={() => setPerdendo(!perdendo)} />
      {perdendo ? (
        <div role="dialog" aria-label="Motivo da perda" className="flex flex-wrap items-center gap-2 rounded-lg border border-erro/30 bg-erro/5 p-3 text-sm">
          <span>Por que o negócio foi perdido?</span>
          {MOTIVOS.map((m) => <Botao key={m} variante="secundario" className="h-8" onClick={() => { marcarPerdido(negocio.id, m, perfil.nome); setPerdendo(false); }}>{m}</Botao>)}
        </div>
      ) : null}
      <BarraEtapas negocio={negocio} aoEscolher={escolher} />
      {destino ? <ConfirmarEtapa n={negocio} etapa={destino} aoCancelar={() => setDestino(null)} aoConfirmar={() => { irPara(negocio.id, destino, perfil.nome); setDestino(null); }} /> : null}
      {aviso ? <p role="alert" className="rounded-lg bg-alerta/10 p-3 text-sm text-alerta">{aviso}</p> : null}
      <Destaques negocio={negocio} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Historico negocio={negocio} autor={perfil.nome} />
        <ResumoLateral negocio={negocio} cliente={cliente} autor={perfil.nome} />
      </div>
      </SoLeitura>
      <EquipeDoNegocio negocio={negocio} perfil={perfil} />
    </section>
  );
}
