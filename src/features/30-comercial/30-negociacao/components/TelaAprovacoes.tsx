/**
 * DMC:    FTT-30-30-40-400A
 * Título: Comercial › Negociação › Fila de aprovações de desconto e de pagamento fora do padrão
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Botao, Etiqueta, Painel } from '@/components/ui';
import { alcadaNecessaria, papelAprovaDesconto, pode, type Perfil } from '@/features/10-acesso';
import { brl } from '@/lib/formato';
import type { Negocio } from '../../00-base/schemas';
import { decidirAprovacao } from '../../00-base/acoes-negocio';
import { clienteDe, hoje, useComercial } from '../../00-base/store';
import { comissaoDaVendedoraNoMes, dreDe } from '../doNegocio';
import { PedidoDeExcecao } from './ExcecaoPagamento';

/** Quem decide: gerência e diretoria. Os demais só acompanham os próprios pedidos. */
/** Decide quem tem "editar" em aprovações na matriz; a alçada (até quanto) continua valendo no banco. */
const decide = (perfil: Perfil): boolean => pode(perfil, 'aprovacoes', true) && perfil.papel !== 'vendedor';

function textoDeQuemAprova(descontoPct: number): string {
  return alcadaNecessaria(descontoPct) === 'diretoria' ? 'Esperando a diretoria (acima da alçada da gerência)' : 'Esperando a gerência comercial';
}

function Pedido({ negocio, nomeCliente, perfil }: { readonly negocio: Negocio; readonly nomeCliente: string; readonly perfil: Perfil }) {
  const [motivo, setMotivo] = useState('');
  const { negocios, config } = useComercial();
  const dre = dreDe(negocio, config.parametros, comissaoDaVendedoraNoMes(negocio, negocios, config.parametros, hoje().slice(0, 7)));
  const pode = papelAprovaDesconto(perfil.papel, negocio.descontoPct);
  const verMargem = decide(perfil);
  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-borda/70 p-4 md:flex-row md:items-center">
      <div className="flex-1">
        <Link to={`/comercial/negocios/${negocio.id}/proposta`} className="font-medium hover:underline">{nomeCliente}</Link>
        <p className="text-sm text-texto-suave">{negocio.titulo} · pedido por {negocio.aprovacao?.pedidoPor}</p>
        <p className="mt-1 text-sm tabular-nums">
          <strong>{negocio.descontoPct.toLocaleString('pt-BR')}%</strong> de desconto · negociado {brl(dre.proposta.negociado)}{verMargem ? ` · margem ${dre.margemPct.toLocaleString('pt-BR')}%` : ''}
        </p>
      </div>
      {pode ? (
        <div className="flex flex-wrap items-center gap-2">
          <input value={motivo} onChange={(e) => setMotivo(e.currentTarget.value)} aria-label="Motivo da recusa" placeholder="Motivo (obrigatório para recusar)" className="h-10 min-w-0 flex-1 clay-campo rounded-xl px-3 text-sm md:w-56 md:flex-none" />
          <Botao variante="secundario" disabled={motivo.trim() === ''} title={motivo.trim() === '' ? 'Escreva o motivo para recusar' : undefined} onClick={() => decidirAprovacao(negocio.id, false, perfil.nome, motivo.trim())}>Recusar</Botao>
          <Botao onClick={() => decidirAprovacao(negocio.id, true, perfil.nome)}>Aprovar</Botao>
        </div>
      ) : <Etiqueta tom="alerta">{textoDeQuemAprova(negocio.descontoPct)}</Etiqueta>}
    </li>
  );
}

export function TelaAprovacoes({ perfil }: { readonly perfil: Perfil }) {
  const { negocios, clientes } = useComercial();
  const meu = (n: Negocio) => n.aprovacao?.pedidoPor === perfil.nome || n.vendedora === perfil.nome || n.vendedora === perfil.nome.split(' ')[0];
  const pendentes = negocios.filter((n) => n.aprovacao?.situacao === 'pendente' && (decide(perfil) || meu(n)));
  const excecoes = negocios.filter((n) => n.pagamento.excecao?.situacao === 'pendente' && !n.contrato && (decide(perfil) || meu(n) || n.pagamento.excecao.pedidoPor === perfil.nome));
  const nome = (n: Negocio) => clienteDe(clientes, n.clienteId)?.nome ?? n.titulo;
  return (
    <section className="flex w-full min-w-0 flex-col gap-4">
      <h1 className="sr-only">Aprovações de desconto</h1>
      <Painel>
        {pendentes.length === 0 && excecoes.length === 0 ? <p className="text-sm text-texto-suave">{decide(perfil) ? 'Nenhum pedido esperando aprovação.' : 'Nenhum pedido seu esperando aprovação.'}</p> : null}
        <ul className="flex flex-col gap-3">
          {pendentes.map((n) => <Pedido key={n.id} negocio={n} perfil={perfil} nomeCliente={nome(n)} />)}
          {excecoes.map((n) => <PedidoDeExcecao key={`ex-${n.id}`} negocio={n} nomeCliente={nome(n)} decide={decide(perfil)} autor={perfil.nome} />)}
        </ul>
      </Painel>
    </section>
  );
}
