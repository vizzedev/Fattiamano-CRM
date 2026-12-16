/**
 * DMC:    FTT-30-80-00-410A
 * Título: Comercial › Fila e briefing › Pedir orçamento e resumo do pedido na página do negócio
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Send } from 'lucide-react';
import { Botao, Campo, Etiqueta } from '@/components/ui';
import { pode, type Perfil } from '@/features/10-acesso';
import { data } from '@/lib/formato';
import { textoDoCampo } from '@/lib/formulario';
import type { Negocio } from '../../00-base/schemas';
import { hoje, useComercial } from '../../00-base/store';
import { Dialogo } from '../../10-funil/components/Dialogo';
import { mudarPedido, pedirOrcamento } from '../acoes';
import { MODELO_DE_PARTIDA, progressoDoBriefing, BRIEFING_VAZIO } from '../briefing';
import { podePedirOrcamento, ROTULO_SITUACAO, situacaoDoPedido, TOM_SITUACAO } from '../fila';
import { useAlteraNegocio } from '../../00-base/edicao';

interface PropsDialogo {
  readonly negocio: Negocio;
  readonly autor: string;
  readonly aoFechar: () => void;
}

export function DialogoPedido({ negocio, autor, aoFechar }: PropsDialogo) {
  const [erro, setErro] = useState('');
  const editando = negocio.pedido !== undefined;
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const pedido = { descricao: textoDoCampo(f, 'descricao'), prazo: textoDoCampo(f, 'prazo') };
    if (pedido.descricao.length < 3) { setErro('Conte em poucas palavras o que o cliente quer.'); return; }
    if (pedido.prazo && pedido.prazo < hoje()) { setErro('O prazo não pode ser no passado.'); return; }
    if (editando) mudarPedido(negocio.id, pedido, autor); else pedirOrcamento(negocio.id, pedido, autor);
    aoFechar();
  }
  return (
    <Dialogo titulo={editando ? 'Mudar o pedido de orçamento' : 'Pedir orçamento ao projeto'} aoFechar={aoFechar}>
      <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          O que o cliente quer
          <textarea name="descricao" rows={4} defaultValue={negocio.pedido?.descricao ?? ''} placeholder="Ambientes, estilo, o que já se sabe…"
            className="clay-campo rounded-2xl px-4 py-3 text-sm font-normal" onChange={() => setErro('')} />
        </label>
        <Campo rotulo="Para quando ele espera ver o orçamento" name="prazo" type="date" min={hoje()} defaultValue={negocio.pedido?.prazo ?? ''} />
        {erro ? <p role="alert" className="text-sm text-erro">{erro}</p> : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Botao type="button" variante="fantasma" onClick={aoFechar}>Cancelar</Botao>
          <Botao type="submit"><Send size={16} aria-hidden /> {editando ? 'Salvar' : 'Enviar para a fila'}</Botao>
        </div>
      </form>
    </Dialogo>
  );
}

function AtalhoBriefing({ negocio, perfil }: { readonly negocio: Negocio; readonly perfil: Perfil }) {
  const { config } = useComercial();
  if (!pode(perfil, 'briefing')) return null;
  const p = progressoDoBriefing(config.modeloBriefing ?? MODELO_DE_PARTIDA, negocio.briefing ?? BRIEFING_VAZIO);
  return (
    <Link to={`/comercial/negocios/${negocio.id}/briefing`} className="clay inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm font-medium hover:text-primaria">
      <ClipboardList size={14} aria-hidden /> Briefing {p.total > 0 ? `${p.feitas}/${p.total}` : ''}
    </Link>
  );
}

/** Faixa na página do negócio: botão de pedir ou o andamento do pedido e do briefing. */
export function PedidoNoNegocio({ negocio, perfil }: { readonly negocio: Negocio; readonly perfil: Perfil }) {
  const [aberto, setAberto] = useState(false);
  const altera = useAlteraNegocio();
  if (negocio.tipo !== 'planejados') return null;
  const podeEditar = altera(negocio) && (pode(perfil, 'funil', true) || pode(perfil, 'fila', true));
  const briefing = <AtalhoBriefing negocio={negocio} perfil={perfil} />;
  const dialogo = aberto ? <DialogoPedido negocio={negocio} autor={perfil.nome} aoFechar={() => setAberto(false)} /> : null;
  if (!negocio.pedido) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-superficie/70 p-3 text-sm">
        <span className="min-w-0 flex-1 basis-56 text-texto-suave">Ainda sem pedido de orçamento ao projeto.</span>
        {briefing}
        {podePedirOrcamento(negocio) && podeEditar ? <Botao className="h-9" onClick={() => setAberto(true)}><Send size={14} aria-hidden /> Pedir orçamento</Botao> : null}
        {dialogo}
      </div>
    );
  }
  return <ComPedido negocio={negocio} briefing={briefing} podeMudar={podeEditar} abrir={() => setAberto(true)} dialogo={dialogo} />;
}

interface PropsComPedido {
  readonly negocio: Negocio;
  readonly briefing: React.ReactNode;
  readonly podeMudar: boolean;
  readonly abrir: () => void;
  readonly dialogo: React.ReactNode;
}

function ComPedido({ negocio, briefing, podeMudar, abrir, dialogo }: PropsComPedido) {
  const s = situacaoDoPedido(negocio);
  const pedido = negocio.pedido;
  if (!pedido) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-superficie/70 p-3 text-sm">
      <span className="flex min-w-0 flex-1 basis-64 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-2 font-medium">Orçamento <Etiqueta tom={TOM_SITUACAO[s]}>{ROTULO_SITUACAO[s]}</Etiqueta></span>
        <span className="text-xs break-words text-texto-suave">
          {pedido.descricao} · com {negocio.projetista || 'ninguém ainda'}{pedido.prazo ? ` · cliente espera até ${data(pedido.prazo)}` : ''}
        </span>
      </span>
      {briefing}
      <Link to="/comercial/fila" className="text-sm text-texto-suave underline-offset-2 hover:text-texto hover:underline">Ver fila</Link>
      {podeMudar && s !== 'fechado' && s !== 'perdido' ? <Botao variante="fantasma" className="h-9" onClick={abrir}>Mudar pedido</Botao> : null}
      {dialogo}
    </div>
  );
}
