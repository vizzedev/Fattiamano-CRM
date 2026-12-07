/**
 * DMC:    FTT-40-20-10-400A
 * Título: Pós-venda › Obra › Tela da obra em tela cheia, no mesmo desenho da tela do negócio comercial
 * BREX:   FTT-00-00-00-022A
 *
 * Volta para o funil com os filtros de onde veio; nome grande com tipo, etapa e código; próximo passo à
 * mão; trilha das etapas com confirmação; destaques; à esquerda fábrica e montagem, à direita pessoas,
 * pagamento e entrega.
 */
import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Botao, Etiqueta } from '@/components/ui';
import { checarMovimento, proximaEtapa } from '../logic';
import { ETAPAS_POS, PROXIMO_PASSO_POS, ROTULO_ETAPA_POS, type EtapaPos, type Obra } from '../schemas';
import { moverPara, useObra } from '../store';
import { AvisoExemplo } from './AvisoExemplo';
import { DestaquesObra, ResumoObra } from './DestaquesObra';
import { EntregaPosObra } from './EntregaPosObra';
import { MontagemAmbientes } from './MontagemAmbientes';
import { PedidosFabrica } from './PedidosFabrica';
import { situacaoDaObra, TOM_SITUACAO } from './situacao';
import { TrilhaObra } from './TrilhaObra';

/** "← Funil do pós-venda" (ou a etapa) volta para de onde a pessoa veio, com os filtros. */
function origemDaVolta(estado: unknown): { readonly para: string; readonly rotulo: string } {
  const de: unknown = typeof estado === 'object' && estado !== null ? Reflect.get(estado, 'de') : undefined;
  if (typeof de !== 'string' || !de.startsWith('/pos-venda')) return { para: '/pos-venda', rotulo: 'Funil do pós-venda' };
  const etapa = ETAPAS_POS.find((e) => de.startsWith(`/pos-venda/etapa/${e}`));
  return { para: de, rotulo: etapa ? ROTULO_ETAPA_POS[etapa] : 'Funil do pós-venda' };
}

function Cabecalho({ obra, aoAvancar }: { readonly obra: Obra; readonly aoAvancar: () => void }) {
  const s = situacaoDaObra(obra);
  const passo = PROXIMO_PASSO_POS[obra.etapa];
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-texto-suave">
          <Etiqueta tom="primaria">Planejados</Etiqueta>
          <span>{ROTULO_ETAPA_POS[obra.etapa]}</span>
          <span aria-hidden>·</span>
          <span className="font-mono">{obra.codigo}</span>
        </p>
        <h1 className="mt-2 text-3xl leading-tight font-semibold tracking-[-0.02em] text-balance">{obra.cliente}</h1>
        <p className="mt-2.5"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${TOM_SITUACAO[s.tom]}`}><span aria-hidden className="size-1.5 rounded-full bg-current" />{s.texto}</span></p>
      </div>
      {passo ? (
        <button type="button" onClick={aoAvancar} className="flex w-64 items-center justify-between gap-2 rounded-xl bg-primaria-suave px-3 py-2 text-left text-[13px] font-semibold text-primaria-escura transition-colors hover:bg-primaria hover:text-white active:translate-y-px">
          {passo}<ArrowRight size={14} aria-hidden className="shrink-0" />
        </button>
      ) : null}
    </header>
  );
}

function ConfirmarEtapa({ de, para, aoConfirmar, aoCancelar }: { readonly de: EtapaPos; readonly para: EtapaPos; readonly aoConfirmar: () => void; readonly aoCancelar: () => void }) {
  return (
    <div role="alertdialog" aria-label="Confirmar mudança de etapa" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-alerta/10 p-3 text-sm">
      <p>Mover de <strong>{ROTULO_ETAPA_POS[de]}</strong> para <strong>{ROTULO_ETAPA_POS[para]}</strong>?</p>
      <span className="flex gap-2">
        <Botao variante="secundario" className="h-9" onClick={aoCancelar}>Cancelar</Botao>
        <Botao className="h-9" onClick={aoConfirmar}>Mover</Botao>
      </span>
    </div>
  );
}

function Corpo({ obra }: { readonly obra: Obra }) {
  const [aviso, setAviso] = useState('');
  const [destino, setDestino] = useState<EtapaPos | null>(null);
  function escolher(etapa: EtapaPos) {
    if (etapa === obra.etapa) { setDestino(null); return; }
    const motivo = checarMovimento(obra, etapa);
    setAviso(motivo);
    setDestino(motivo ? null : etapa);
  }
  return (
    <>
      <Cabecalho obra={obra} aoAvancar={() => escolher(proximaEtapa(obra.etapa))} />
      <TrilhaObra etapa={obra.etapa} aoEscolher={escolher} />
      {destino ? <ConfirmarEtapa de={obra.etapa} para={destino} aoCancelar={() => setDestino(null)} aoConfirmar={() => { moverPara(obra.id, destino); setDestino(null); }} /> : null}
      {aviso ? <p role="alert" className="rounded-lg bg-alerta/10 p-3 text-sm text-alerta">{aviso}</p> : null}
      <DestaquesObra obra={obra} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <PedidosFabrica obra={obra} />
          <MontagemAmbientes obra={obra} />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <ResumoObra obra={obra} />
          <EntregaPosObra obra={obra} />
        </div>
      </div>
    </>
  );
}

export function TelaObra() {
  const { id } = useParams();
  const volta = origemDaVolta(useLocation().state);
  const obra = useObra(id);
  if (!obra) return <p className="text-texto-suave">Obra não encontrada. <Link className="text-primaria underline" to="/pos-venda">Voltar ao funil</Link></p>;
  return (
    <section className="flex w-full flex-col gap-5">
      <Link to={volta.para} className="flex items-center gap-1 text-sm text-texto-suave hover:text-texto"><ArrowLeft size={14} aria-hidden /> {volta.rotulo}</Link>
      <AvisoExemplo />
      <Corpo key={obra.id} obra={obra} />
    </section>
  );
}
