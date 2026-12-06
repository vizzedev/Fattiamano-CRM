/**
 * DMC:    FTT-30-30-55-400A
 * Título: Comercial › Negociação › Pagamento fora do padrão: aviso na mesa, pedido e decisão da aprovação
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Botao, Etiqueta } from '@/components/ui';
import type { Perfil } from '@/features/10-acesso';
import { decidirExcecao, pedirExcecao } from '../../00-base/acoes-excecao';
import type { Negocio } from '../../00-base/schemas';
import { APROVA_EXCECAO, aprovacaoCobre, foraDoPadrao } from '../excecao';
import type { Parametros, Proposta } from '../logic';

interface Props {
  readonly negocio: Negocio;
  readonly p: Proposta;
  readonly parametros: Parametros;
  readonly perfil: Perfil;
}

function Situacao({ negocio, p, parametros, perfil }: Props) {
  const f = foraDoPadrao(negocio.pagamento, p, parametros);
  const ex = negocio.pagamento.excecao;
  if (APROVA_EXCECAO.has(perfil.papel)) return <Etiqueta tom="sucesso">Você pode aprovar esta condição</Etiqueta>;
  if (aprovacaoCobre(ex, f.pedido)) return <Etiqueta tom="sucesso">Aprovado por {ex?.decididoPor}</Etiqueta>;
  if (ex?.situacao === 'pendente') return <Etiqueta tom="alerta">Aguardando a gerência ou a diretoria</Etiqueta>;
  return <Pedir negocio={negocio} pedir={() => pedirExcecao(negocio.id, f.pedido, f.motivos, perfil.nome)} />;
}

function Pedir({ negocio, pedir }: { readonly negocio: Negocio; readonly pedir: () => void }) {
  const ex = negocio.pagamento.excecao;
  return (
    <span className="flex flex-wrap items-center gap-2">
      {ex?.situacao === 'recusada' ? <Etiqueta tom="erro">Recusado{ex.motivo ? `: ${ex.motivo}` : ''}</Etiqueta> : null}
      {ex?.situacao === 'aprovada' ? <Etiqueta tom="alerta">A condição mudou depois da aprovação</Etiqueta> : null}
      <Botao className="h-8" onClick={pedir}>Pedir aprovação</Botao>
    </span>
  );
}

/** Na mesa: o que está fora do padrão e em que pé está a aprovação. Dentro do padrão, nada aparece. */
export function CaixaForaDoPadrao(props: Props) {
  const f = foraDoPadrao(props.negocio.pagamento, props.p, props.parametros);
  if (f.motivos.length === 0) return null;
  return (
    <div role="status" className="flex flex-col gap-2 rounded-xl border border-alerta/40 bg-alerta/10 p-3 text-sm sm:col-span-2">
      <p className="font-medium">Condição fora do padrão</p>
      <ul className="list-disc pl-5 text-xs text-texto-suave">{f.motivos.map((m) => <li key={m}>{m}</li>)}</ul>
      <p className="text-xs text-texto-suave">Orçamento e contrato só saem com o ok da gerência comercial ou da diretoria.</p>
      <div className="flex"><Situacao {...props} /></div>
    </div>
  );
}

/** Um pedido na tela de aprovações. */
export function PedidoDeExcecao({ negocio, nomeCliente, decide, autor }: { readonly negocio: Negocio; readonly nomeCliente: string; readonly decide: boolean; readonly autor: string }) {
  const [motivo, setMotivo] = useState('');
  const ex = negocio.pagamento.excecao;
  if (!ex) return null;
  const itens = [
    ex.semJurosAte > 0 ? `saldo em ${ex.semJurosAte}× sem juros` : '',
    ex.entradaVezes > 4 ? `entrada em ${ex.entradaVezes} vezes` : '',
    `entrada mínima ${ex.entradaMinima.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`,
  ].filter(Boolean);
  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-borda/70 p-4 md:flex-row md:items-center">
      <div className="min-w-0 flex-1">
        <Link to={`/comercial/negocios/${negocio.id}/proposta`} className="font-medium hover:underline">{nomeCliente}</Link>
        <p className="text-sm text-texto-suave">{negocio.titulo} · pedido por {ex.pedidoPor}</p>
        <p className="mt-1 text-sm"><strong>Pagamento fora do padrão:</strong> {itens.join(', ')}</p>
      </div>
      {decide ? (
        <div className="flex flex-wrap items-center gap-2">
          <input value={motivo} onChange={(e) => setMotivo(e.currentTarget.value)} aria-label="Motivo da recusa" placeholder="Motivo (obrigatório para recusar)" className="h-10 min-w-0 flex-1 clay-campo rounded-xl px-3 text-sm md:w-56 md:flex-none" />
          <Botao variante="secundario" disabled={motivo.trim() === ''} onClick={() => decidirExcecao(negocio.id, false, autor, motivo.trim())}>Recusar</Botao>
          <Botao onClick={() => decidirExcecao(negocio.id, true, autor)}>Aprovar</Botao>
        </div>
      ) : <Etiqueta tom="alerta">Esperando a gerência ou a diretoria</Etiqueta>}
    </li>
  );
}
