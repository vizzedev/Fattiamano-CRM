/**
 * DMC:    FTT-30-40-10-400A
 * Título: Comercial › Clientes › Ficha do cliente
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil } from 'lucide-react';
import { Botao, Etiqueta, Painel } from '@/components/ui';
import { criaLead, pode, type Perfil } from '@/features/10-acesso';
import { brl, data } from '@/lib/formato';
import { ROTULO_CAPTACAO, ROTULO_ETAPA, ROTULO_ORIGEM, type Cliente, type Negocio } from '../../00-base/schemas';
import { clienteDe, useComercial } from '../../00-base/store';
import { propostaDoNegocio } from '../../30-negociacao/doNegocio';
import { pendenciasParaContrato } from '../logic';
import { FormCliente } from './FormCliente';
import { BotaoVoltarAoFunil } from './VoltarAoFunil';

const SITUACAO = { ganho: 'Ganho', perdido: 'Perdido' } as const;

/** Quem trouxe e o arquiteto, sem repetir o nome quando é a mesma pessoa. */
export function textoCaptacao(n: Negocio): string {
  if (n.captacaoTipo === 'arquiteto' && n.captacao === n.arquiteto) return `Arquiteto(a) ${n.arquiteto}, que trouxe o cliente`;
  const trouxe = n.captacaoTipo === 'vendedora' ? `Trouxe: ${n.captacao} (vendas)` : `Trouxe: ${n.captacao}, ${ROTULO_CAPTACAO[n.captacaoTipo].toLowerCase()}`;
  return n.arquiteto ? `${trouxe} · Arquiteto(a): ${n.arquiteto}` : trouxe;
}

function CartaoNegocioCliente({ n }: { readonly n: Negocio }) {
  const p = propostaDoNegocio(n, useComercial().config.parametros);
  return (
    <Link to={`/comercial/negocios/${n.id}`} className="block clay rounded-3xl p-4 hover:border-primaria">
      <p className="flex items-center justify-between gap-2">
        <Etiqueta tom={n.tipo === 'planejados' ? 'primaria' : 'petroleo'}>{n.tipo === 'planejados' ? 'Planejados' : 'Móveis soltos'}</Etiqueta>
        <span className="text-xs text-texto-suave">{n.contrato ? `Contrato ${n.contrato.numero}` : 'contrato próprio'}</span>
      </p>
      <p className="mt-2 font-medium">{n.situacao === 'aberto' ? ROTULO_ETAPA[n.etapa] : SITUACAO[n.situacao]}</p>
      <p className="text-sm text-texto-suave">Vendedor(a): {n.vendedora || '—'}</p>
      <p className="mt-1 text-xs text-texto-suave">{textoCaptacao(n)}</p>
      <p className="mt-2 text-sm tabular-nums">{p ? `Negociado ${brl(p.negociado)}` : 'Sem proposta ainda'}</p>
      <p className="text-xs text-texto-suave">Próximo contato {data(n.proximoContato)}</p>
    </Link>
  );
}

function Dados({ cliente }: { readonly cliente: Cliente }) {
  const pf = cliente.tipoPessoa === 'pf';
  const linhas = [
    [pf ? 'CPF' : 'CNPJ', cliente.documento], ['Telefone', cliente.telefone], ['E-mail', cliente.email],
    [pf ? 'Residência' : 'Sede', cliente.endereco], ['Obra', cliente.enderecoObra], ['Como chegou', ROTULO_ORIGEM[cliente.origem]],
  ];
  const faltas = pendenciasParaContrato(cliente);
  return (
    <>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
        {linhas.map(([k, v]) => <div key={k} className="contents"><dt className="text-texto-suave">{k}</dt><dd className={v ? '' : 'text-texto-suave'}>{v || '—'}</dd></div>)}
      </dl>
      {faltas.length > 0 ? <p className="mt-3 rounded-lg bg-alerta/10 p-2 text-xs text-alerta">Para o contrato falta: {faltas.join(', ')}.</p> : null}
    </>
  );
}

export function FichaCliente({ perfil }: { readonly perfil: Perfil }) {
  const { id } = useParams();
  const { clientes, negocios } = useComercial();
  const [editando, setEditando] = useState(false);
  const cliente = clienteDe(clientes, id);
  if (!cliente) return <p className="text-texto-suave">Cliente não encontrado.</p>;
  const acao = editando || !pode(perfil, 'clientes', true) ? null : <Botao variante="fantasma" className="h-8" onClick={() => setEditando(true)}><Pencil size={14} aria-hidden /> Editar</Botao>;
  return (
    <section className="flex w-full flex-col gap-4">
      <Link to="/comercial/clientes" className="flex items-center gap-1 text-sm text-texto-suave hover:text-texto"><ArrowLeft size={14} aria-hidden /> Clientes</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="min-w-0 text-2xl font-semibold break-words">{cliente.nome}</h1>
        {criaLead(perfil) ? <BotaoVoltarAoFunil cliente={cliente} perfil={perfil} /> : null}
      </div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Painel titulo="Cadastro" acao={acao}>
          {editando ? <FormCliente cliente={cliente} autor={perfil.nome} aoTerminar={() => setEditando(false)} /> : <Dados cliente={cliente} />}
        </Painel>
        <div className="grid content-start gap-3 sm:grid-cols-2">
          {negocios.filter((n) => n.clienteId === cliente.id).map((n) => <CartaoNegocioCliente key={n.id} n={n} />)}
        </div>
      </div>
    </section>
  );
}
