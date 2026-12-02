/**
 * DMC:    FTT-30-30-00-400A
 * Título: Comercial › Negociação › Mesa de negociação
 * BREX:   FTT-00-00-00-022A
 */
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileSignature, FileText } from 'lucide-react';
import { papelAprovaDesconto, type Perfil } from '@/features/10-acesso';
import { brl } from '@/lib/formato';
import { descontoLiberado } from '../../00-base/logic';
import type { Negocio } from '../../00-base/schemas';
import { hoje, useComercial } from '../../00-base/store';
import { dreDoNegocio } from '../dre';
import { entradaDoNegocio } from '../doNegocio';
import { cronograma, entradaDepoisDoPedido } from '../pagamento';
import { ControlesProposta } from './ControlesProposta';
import { Cronograma } from './Cronograma';
import { ListaAmbientes } from './ListaAmbientes';
import { PainelDre } from './PainelDre';
import { PainelPagamento } from './PainelPagamento';

function Kpi({ rotulo, valor, destaque = false }: { readonly rotulo: string; readonly valor: string; readonly destaque?: boolean }) {
  return (
    <div className={`rounded-xl border p-3 ${destaque ? 'border-primaria bg-primaria-suave' : 'border-borda bg-superficie'}`}>
      <p className="text-xs text-texto-suave">{rotulo}</p>
      <p className="text-lg font-semibold tabular-nums">{valor}</p>
    </div>
  );
}

function Acoes({ negocio, liberado }: { readonly negocio: Negocio; readonly liberado: boolean }) {
  const classe = 'flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium';
  const temAmbiente = negocio.ambientes.some((a) => a.ativo);
  if (!temAmbiente) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link to={`/comercial/negocios/${negocio.id}/orcamento`} className={`${classe} border border-borda bg-superficie hover:bg-fundo`}><FileText size={16} aria-hidden /> Orçamento em PDF</Link>
      {liberado ? (
        <Link to={`/comercial/negocios/${negocio.id}/contrato`} className={`${classe} bg-primaria text-white hover:bg-primaria-escura`}><FileSignature size={16} aria-hidden /> {negocio.contrato ? `Contrato ${negocio.contrato.numero}` : 'Ir para o contrato'}</Link>
      ) : <span className="text-xs text-texto-suave">O contrato libera depois que o desconto for aprovado.</span>}
    </div>
  );
}

export function MesaNegociacao({ perfil }: { readonly perfil: Perfil }) {
  const { id } = useParams();
  const { negocios, clientes, config } = useComercial();
  const negocio = negocios.find((n) => n.id === id);
  if (!negocio) return <p className="text-texto-suave">Negócio não encontrado.</p>;
  const cliente = clientes.find((c) => c.id === negocio.clienteId);
  const dre = dreDoNegocio(entradaDoNegocio(negocio), config.parametros);
  const p = dre.proposta;
  const parcelas = cronograma(p, negocio.pagamento, hoje());
  const liberado = descontoLiberado(negocio, (pct) => papelAprovaDesconto(perfil.papel, pct));
  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-4">
      <Link to={`/comercial/negocios/${negocio.id}`} className="flex items-center gap-1 text-sm text-texto-suave hover:text-texto"><ArrowLeft size={14} aria-hidden /> {cliente?.nome ?? 'Negócio'}</Link>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Mesa de negociação</h1>
        <Acoes negocio={negocio} liberado={liberado} />
      </header>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi rotulo="Valor de tabela" valor={brl(p.tabela)} />
        <Kpi rotulo="Desconto" valor={brl(p.desconto)} />
        <Kpi rotulo="Valor negociado" valor={brl(p.negociado)} destaque />
        <Kpi rotulo="Total para o cliente" valor={brl(p.totalCliente)} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex flex-col gap-4">
          <ListaAmbientes negocio={negocio} autor={perfil.nome} />
          {p.negociado > 0 ? <Cronograma parcelas={parcelas} contas={config.contas} avisoPedido={entradaDepoisDoPedido(parcelas, negocio.pagamento.dataPedidoFabrica)} /> : null}
        </div>
        <div className="flex flex-col gap-4">
          <ControlesProposta negocio={negocio} perfil={perfil} p={p} />
          <PainelPagamento negocio={negocio} p={p} contas={config.contas} parametros={config.parametros} />
          <PainelDre dre={dre} />
        </div>
      </div>
    </section>
  );
}
