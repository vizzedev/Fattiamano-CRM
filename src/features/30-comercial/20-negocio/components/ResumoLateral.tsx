/**
 * DMC:    FTT-30-20-30-400A
 * Título: Comercial › Negócio › Resumo da proposta e do projeto
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import { Botao, Etiqueta, Painel } from '@/components/ui';
import { brl, data } from '@/lib/formato';
import { ROTULO_CAPTACAO, type Cliente, type Negocio, type PedidoAprovacao } from '../../00-base/schemas';
import { EditarCaptacao } from './EditarCaptacao';
import { propostaDoNegocio } from '../../30-negociacao/doNegocio';
import { useComercial } from '../../00-base/store';
import { rotuloVersao } from '../../00-base/logic';

function Linha({ rotulo, valor, forte = false }: { readonly rotulo: string; readonly valor: string; readonly forte?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 border-b border-dashed border-borda py-1.5 text-sm last:border-0 ${forte ? 'font-semibold' : ''}`}>
      <span className="text-texto-suave">{rotulo}</span><span className="tabular-nums">{valor}</span>
    </div>
  );
}

function EtiquetaAprovacao({ ap }: { readonly ap: PedidoAprovacao | undefined }) {
  if (!ap) return null;
  const tom = ap.situacao === 'pendente' ? 'alerta' : ap.situacao === 'aprovada' ? 'sucesso' : 'erro';
  return <p className="mt-2"><Etiqueta tom={tom}>Desconto {ap.situacao}</Etiqueta></p>;
}

function ListaPessoas({ negocio, cliente }: { readonly negocio: Negocio; readonly cliente: Cliente | undefined }) {
  const planejados = negocio.tipo === 'planejados';
  const trouxe = negocio.captacaoTipo === 'vendedora' ? `${negocio.captacao} (vendas)` : `${negocio.captacao}, ${ROTULO_CAPTACAO[negocio.captacaoTipo].toLowerCase()}`;
  return (
    <>
      <Linha rotulo="Cliente" valor={cliente?.nome ?? '—'} />
      <Linha rotulo="Vendedor(a)" valor={negocio.vendedora || '—'} />
      {planejados ? <Linha rotulo="Projetista" valor={negocio.projetista || '—'} /> : null}
      <Linha rotulo="Quem trouxe" valor={trouxe} />
      <Linha rotulo="Arquiteto" valor={negocio.arquiteto ? `${negocio.arquiteto} · RT ${negocio.rtPct}%` : '—'} />
      <Linha rotulo="Próximo contato" valor={data(negocio.proximoContato)} />
      {planejados ? <Linha rotulo="Projeto" valor={negocio.versaoProjeto > 0 ? rotuloVersao(negocio.versaoProjeto) : 'Sem projeto'} /> : null}
    </>
  );
}

function PainelPessoas({ negocio, cliente, autor }: { readonly negocio: Negocio; readonly cliente: Cliente | undefined; readonly autor: string }) {
  const [editando, setEditando] = useState(false);
  const acao = editando ? null : <Botao variante="fantasma" className="h-8" onClick={() => setEditando(true)}><Pencil size={14} aria-hidden /> Editar</Botao>;
  return (
    <Painel titulo="Pessoas" acao={acao}>
      {editando ? <EditarCaptacao negocio={negocio} autor={autor} aoTerminar={() => setEditando(false)} /> : (
        <ListaPessoas negocio={negocio} cliente={cliente} />
      )}
    </Painel>
  );
}

export function ResumoLateral({ negocio, cliente, autor }: { readonly negocio: Negocio; readonly cliente: Cliente | undefined; readonly autor: string }) {
  const p = propostaDoNegocio(negocio, useComercial().config.parametros);
  return (
    <div className="flex flex-col gap-4">
      <Painel titulo="Proposta atual">
        {p ? (
          <>
            <Linha rotulo="Tabela" valor={brl(p.tabela)} />
            <Linha rotulo={`Desconto ${negocio.descontoPct.toLocaleString('pt-BR')}%`} valor={`− ${brl(p.desconto)}`} />
            <Linha rotulo="Negociado" valor={brl(p.negociado)} forte />
            {p.juros > 0 ? <Linha rotulo={negocio.pagamento.modalidade === 'cartao' ? 'Total com a taxa do cartão' : 'Total com juros'} valor={brl(p.totalCliente)} /> : null}
            <EtiquetaAprovacao ap={negocio.aprovacao} />
          </>
        ) : <p className="text-sm text-texto-suave">Ainda sem proposta. Importe a pasta do PROMOB na mesa de negociação.</p>}
        <Link to={`/comercial/negocios/${negocio.id}/proposta`} className="clay mt-3 flex h-10 w-full items-center justify-center rounded-full px-5 text-sm font-medium text-texto transition-all hover:text-primaria">Abrir mesa de negociação</Link>
      </Painel>
      <PainelPessoas negocio={negocio} cliente={cliente} autor={autor} />
    </div>
  );
}
