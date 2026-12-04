/**
 * DMC:    FTT-30-20-30-400A
 * Título: Comercial › Negócio › Resumo da proposta e do projeto
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Pencil } from 'lucide-react';
import { Botao, Etiqueta, Painel } from '@/components/ui';
import { brl } from '@/lib/formato';
import { Avatar } from '../../00-base/components/Avatar';
import { ROTULO_CAPTACAO, type Cliente, type Negocio, type PedidoAprovacao } from '../../00-base/schemas';
import { EditarCaptacao } from './EditarCaptacao';
import { propostaDoNegocio } from '../../30-negociacao/doNegocio';
import { useComercial } from '../../00-base/store';
import { rotuloVersao } from '../../00-base/logic';

function Linha({ rotulo, valor }: { readonly rotulo: string; readonly valor: string }) {
  return (
    <div className="flex justify-between gap-3 py-1 text-sm">
      <span className="text-texto-suave">{rotulo}</span><span className="tabular-nums">{valor}</span>
    </div>
  );
}

function EtiquetaAprovacao({ ap }: { readonly ap: PedidoAprovacao | undefined }) {
  if (!ap) return null;
  const tom = ap.situacao === 'pendente' ? 'alerta' : ap.situacao === 'aprovada' ? 'sucesso' : 'erro';
  return <Etiqueta tom={tom}>Desconto {ap.situacao}</Etiqueta>;
}

/** Uma pessoa do negócio: avatar, nome e o papel embaixo, em letra menor. */
function Pessoa({ nome, papel, tom = 'chumbo' }: { readonly nome: string; readonly papel: string; readonly tom?: 'chumbo' | 'suave' }) {
  return (
    <li className="flex min-w-0 items-center gap-2.5">
      <Avatar nome={nome} descricao={nome ? `${nome} · ${papel}` : `${papel} a definir`} tom={tom} />
      <span className="flex min-w-0 flex-col">
        <span className={`truncate text-sm font-medium ${nome ? '' : 'text-texto-suave'}`}>{nome || 'A definir'}</span>
        <span className="truncate text-xs text-texto-suave">{papel}</span>
      </span>
    </li>
  );
}

function ListaPessoas({ negocio, cliente }: { readonly negocio: Negocio; readonly cliente: Cliente | undefined }) {
  const origem = negocio.captacaoTipo === 'vendedora' ? 'vendas' : ROTULO_CAPTACAO[negocio.captacaoTipo].toLowerCase();
  // Quem trouxe o contato e já aparece na lista ganha só a observação, sem repetir a pessoa.
  const ja = [negocio.vendedora, negocio.tipo === 'planejados' ? negocio.projetista : '', negocio.arquiteto].includes(negocio.captacao) && negocio.captacao !== '';
  const marca = (nome: string, papel: string) => (ja && nome === negocio.captacao ? `${papel} · trouxe o contato` : papel);
  return (
    <ul className="grid grid-cols-1 gap-x-4 gap-y-3.5 sm:grid-cols-2">
      <Pessoa nome={cliente?.nome ?? ''} papel="Cliente" tom="suave" />
      <Pessoa nome={negocio.vendedora} papel={marca(negocio.vendedora, 'Vendedor(a)')} />
      {negocio.tipo === 'planejados' ? <Pessoa nome={negocio.projetista} papel={marca(negocio.projetista, 'Projetista')} /> : null}
      {negocio.arquiteto ? <Pessoa nome={negocio.arquiteto} papel={marca(negocio.arquiteto, `Arquiteto · RT ${negocio.rtPct}%`)} tom="suave" /> : null}
      {ja ? null : <Pessoa nome={negocio.captacao} papel={`Trouxe o contato (${origem})`} tom="suave" />}
    </ul>
  );
}

function PainelPessoas({ negocio, cliente, autor }: { readonly negocio: Negocio; readonly cliente: Cliente | undefined; readonly autor: string }) {
  const [editando, setEditando] = useState(false);
  const acao = editando ? null : <Botao variante="fantasma" className="h-8 px-3" onClick={() => setEditando(true)}><Pencil size={14} aria-hidden /> Editar</Botao>;
  return (
    <Painel titulo="Pessoas" acao={acao}>
      {editando ? <EditarCaptacao negocio={negocio} autor={autor} aoTerminar={() => setEditando(false)} /> : (
        <ListaPessoas negocio={negocio} cliente={cliente} />
      )}
    </Painel>
  );
}

/** Proposta: o valor negociado em destaque; tabela, desconto e juros como apoio. */
function PainelProposta({ negocio }: { readonly negocio: Negocio }) {
  const p = propostaDoNegocio(negocio, useComercial().config.parametros);
  const versao = negocio.tipo === 'planejados' ? (negocio.versaoProjeto > 0 ? `Projeto ${rotuloVersao(negocio.versaoProjeto)}` : 'Sem projeto') : 'Móveis soltos';
  return (
    <Painel titulo="Proposta" acao={<span className="text-xs text-texto-suave">{versao}</span>}>
      {p ? (
        <>
          <Linha rotulo="Tabela" valor={brl(p.tabela)} />
          <Linha rotulo={`Desconto ${negocio.descontoPct.toLocaleString('pt-BR')}%`} valor={`− ${brl(p.desconto)}`} />
          <div className="mt-1.5 flex items-baseline justify-between gap-3 border-t border-borda/70 pt-2.5">
            <span className="text-sm font-medium">Negociado</span>
            <span className="text-xl font-semibold tracking-[-0.01em] tabular-nums">{brl(p.negociado)}</span>
          </div>
          {p.juros > 0 ? <Linha rotulo={negocio.pagamento.modalidade === 'cartao' ? 'Com a taxa do cartão' : 'Com juros'} valor={brl(p.totalCliente)} /> : null}
          <div className="mt-2"><EtiquetaAprovacao ap={negocio.aprovacao} /></div>
        </>
      ) : <p className="text-sm leading-relaxed text-texto-suave">Ainda sem proposta. Importe a pasta do PROMOB na mesa de negociação.</p>}
      <Link to={`/comercial/negocios/${negocio.id}/proposta`} className="clay mt-4 flex h-10 w-full items-center justify-center gap-1.5 rounded-full px-5 text-sm font-medium text-texto transition-all hover:text-primaria">Abrir mesa de negociação <ArrowRight size={14} aria-hidden /></Link>
    </Painel>
  );
}

export function ResumoLateral({ negocio, cliente, autor }: { readonly negocio: Negocio; readonly cliente: Cliente | undefined; readonly autor: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PainelProposta negocio={negocio} />
      <PainelPessoas negocio={negocio} cliente={cliente} autor={autor} />
    </div>
  );
}
