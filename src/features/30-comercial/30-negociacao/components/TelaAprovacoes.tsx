/**
 * DMC:    FTT-30-30-40-400A
 * Título: Comercial › Negociação › Fila de aprovações de desconto
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Botao, Etiqueta, Painel } from '@/components/ui';
import { papelAprovaDesconto, type Perfil } from '@/features/10-acesso';
import { brl } from '@/lib/formato';
import type { Negocio } from '../../00-base/schemas';
import { decidirAprovacao, useComercial } from '../../00-base/store';
import { calcularProposta } from '../logic';

function Pedido({ negocio, nomeCliente, perfil }: { readonly negocio: Negocio; readonly nomeCliente: string; readonly perfil: Perfil }) {
  const [motivo, setMotivo] = useState('');
  const custos = negocio.ambientes.filter((a) => a.ativo).map((a) => a.custoFabrica);
  const p = calcularProposta({ custos, descontoPct: negocio.descontoPct, parcelas: negocio.parcelasSaldo, comArquiteto: negocio.arquiteto !== '' });
  const pode = papelAprovaDesconto(perfil.papel, negocio.descontoPct);
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-borda p-4 md:flex-row md:items-center">
      <div className="flex-1">
        <Link to={`/comercial/negocios/${negocio.id}/proposta`} className="font-medium hover:underline">{nomeCliente}</Link>
        <p className="text-sm text-texto-suave">{negocio.titulo} · pedido por {negocio.aprovacao?.pedidoPor}</p>
        <p className="mt-1 text-sm tabular-nums">
          <strong>{negocio.descontoPct.toLocaleString('pt-BR')}%</strong> de desconto · negociado {brl(p.negociado)} · margem {p.margemPct.toLocaleString('pt-BR')}%
        </p>
      </div>
      {pode ? (
        <div className="flex flex-wrap items-center gap-2">
          <input value={motivo} onChange={(e) => setMotivo(e.currentTarget.value)} placeholder="Motivo (para recusar)" className="h-9 rounded-lg border border-borda px-2 text-sm" />
          <Botao variante="secundario" disabled={motivo.trim() === ''} onClick={() => decidirAprovacao(negocio.id, false, perfil.nome, motivo.trim())}>Recusar</Botao>
          <Botao onClick={() => decidirAprovacao(negocio.id, true, perfil.nome)}>Aprovar</Botao>
        </div>
      ) : <Etiqueta tom="alerta">Só a diretoria aprova acima de 15%</Etiqueta>}
    </li>
  );
}

export function TelaAprovacoes({ perfil }: { readonly perfil: Perfil }) {
  const { negocios, clientes } = useComercial();
  const pendentes = negocios.filter((n) => n.aprovacao?.situacao === 'pendente');
  return (
    <section className="mx-auto flex max-w-5xl flex-col gap-4">
      <h1 className="text-2xl font-semibold">Aprovações de desconto</h1>
      <Painel>
        {pendentes.length === 0 ? <p className="text-sm text-texto-suave">Nenhum pedido esperando aprovação.</p> : null}
        <ul className="flex flex-col gap-3">
          {pendentes.map((n) => <Pedido key={n.id} negocio={n} perfil={perfil} nomeCliente={clientes.find((c) => c.id === n.clienteId)?.nome ?? n.titulo} />)}
        </ul>
      </Painel>
    </section>
  );
}
