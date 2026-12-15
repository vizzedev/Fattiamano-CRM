/**
 * DMC:    FTT-30-30-00-400A
 * Título: Comercial › Negociação › Mesa de negociação
 * BREX:   FTT-00-00-00-022A
 */
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileSignature, FileText, Lock } from 'lucide-react';
import { papelAprovaDesconto, pode, type Perfil } from '@/features/10-acesso';
import { brl } from '@/lib/formato';
import { descontoLiberado } from '../../00-base/logic';
import type { Negocio } from '../../00-base/schemas';
import { clienteDe, hoje, useComercial } from '../../00-base/store';
import { AvisoSoLeitura, SoLeitura } from '../../00-base/components/SoLeitura';
import { comissaoDaVendedoraNoMes, dreDe, pagamentoLiberadoDoNegocio, parametrosDoNegocio } from '../doNegocio';
import type { Parametros } from '../logic';
import { cronograma, entradaDepoisDoPedido } from '../pagamento';
import { ControlesProposta } from './ControlesProposta';
import { Cronograma } from './Cronograma';
import { ListaAmbientes } from './ListaAmbientes';
import { PainelDre } from './PainelDre';
import { PainelPagamento } from './PainelPagamento';
import { BotaoApresentar, PainelVersoes } from '../../90-promob/components/Versoes';
import { avisoDeOutro, useAlteraNegocio } from '../../00-base/edicao';

function Kpi({ rotulo, valor, destaque = false }: { readonly rotulo: string; readonly valor: string; readonly destaque?: boolean }) {
  return (
    <div className={`min-w-0 rounded-xl border p-3 ${destaque ? 'border-primaria bg-primaria-suave' : 'border-borda bg-superficie'}`}>
      <p className="text-xs text-texto-suave">{rotulo}</p>
      <p className="text-base font-semibold break-words tabular-nums sm:text-lg">{valor}</p>
    </div>
  );
}

function Acoes({ negocio, liberado }: { readonly negocio: Negocio; readonly liberado: boolean }) {
  const classe = 'flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium';
  const temAmbiente = negocio.ambientes.some((a) => a.ativo);
  if (!temAmbiente) return null;
  // Desconto fora da alçada e sem aprovação não sai em papel nenhum: nem orçamento, nem contrato.
  if (!liberado && !negocio.contrato) return <span className="max-w-xs text-xs text-texto-suave">Orçamento e contrato liberam depois da aprovação do desconto ou do pagamento fora do padrão.</span>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link to={`/comercial/negocios/${negocio.id}/orcamento`} className={`${classe} border border-borda bg-superficie hover:bg-fundo`}><FileText size={16} aria-hidden /> Orçamento em PDF</Link>
      <Link to={`/comercial/negocios/${negocio.id}/contrato`} className={`${classe} clay-primario text-white hover:brightness-105`}><FileSignature size={16} aria-hidden /> {negocio.contrato ? `Contrato ${negocio.contrato.numero}` : 'Ir para o contrato'}</Link>
    </div>
  );
}

interface PropsTopo {
  readonly negocio: Negocio;
  readonly perfil: Perfil;
  readonly liberado: boolean;
  readonly total: number;
}

function Topo({ negocio, perfil, liberado, total }: PropsTopo) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="sr-only">Mesa de negociação</h1>
      <span className="flex flex-wrap items-center gap-2">
        {liberado && negocio.ambientes.some((a) => a.ativo) ? <BotaoApresentar negocio={negocio} perfil={perfil} total={total} /> : null}
        <Acoes negocio={negocio} liberado={liberado} />
      </span>
    </header>
  );
}

/** Orçamento e contrato liberados: desconto dentro da alçada (ou aprovado) e pagamento no padrão (ou aprovado). */
function liberadoNaMesa(negocio: Negocio, parametros: Parametros, perfil: Perfil): boolean {
  return descontoLiberado(negocio, (pct) => papelAprovaDesconto(perfil.papel, pct)) && pagamentoLiberadoDoNegocio(negocio, parametros, perfil.papel);
}

/** Por que a mesa está só para ver: o perfil não edita, ou o negócio é de outra vendedora. */
const textoSoLeitura = (negocio: Negocio, seu: boolean): string => (seu ? 'Seu perfil só vê a mesa: os valores aparecem, mas não dá para mudar desconto, ambientes ou pagamento.' : avisoDeOutro(negocio));

/** Mexe na mesa quem tem a permissão e, se for vendedor, só nos negócios dele. */
const editaAMesa = (perfil: Perfil, seu: boolean): boolean => pode(perfil, 'mesa', true) && seu;

export function MesaNegociacao({ perfil }: { readonly perfil: Perfil }) {
  const { id } = useParams();
  const { negocios, clientes, config } = useComercial();
  const altera = useAlteraNegocio();
  const negocio = negocios.find((n) => n.id === id);
  if (!negocio) return <p className="text-texto-suave">Negócio não encontrado.</p>;
  const cliente = clienteDe(clientes, negocio.clienteId);
  const dre = dreDe(negocio, config.parametros, comissaoDaVendedoraNoMes(negocio, negocios, config.parametros, hoje().slice(0, 7)));
  const parametros = parametrosDoNegocio(negocio, config.parametros);
  const p = dre.proposta;
  const travada = negocio.contrato !== undefined;
  const edita = editaAMesa(perfil, altera(negocio));
  const parcelas = cronograma(p, negocio.pagamento, hoje());
  const liberado = liberadoNaMesa(negocio, config.parametros, perfil);
  return (
    <section className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-4">
      <Link to={`/comercial/negocios/${negocio.id}`} className="flex items-center gap-1 text-sm text-texto-suave hover:text-texto"><ArrowLeft size={14} aria-hidden /> {cliente?.nome ?? 'Negócio'}</Link>
      <Topo negocio={negocio} perfil={perfil} liberado={liberado} total={p.negociado} />
      <AvisoSoLeitura mostrar={!edita} texto={textoSoLeitura(negocio, altera(negocio))} />
      {travada ? (
        <p className="flex items-start gap-2 rounded-2xl bg-petroleo/10 p-3 text-sm text-petroleo">
          <Lock size={16} aria-hidden className="mt-0.5 shrink-0" />
          <span>Contrato {negocio.contrato?.numero} {negocio.assinadoEm ? 'assinado' : 'emitido'}: valores, ambientes e pagamento ficam travados, inclusive se os Parâmetros mudarem.</span>
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi rotulo="Valor de tabela" valor={brl(p.tabela)} />
        <Kpi rotulo="Desconto" valor={brl(p.desconto)} />
        <Kpi rotulo="Valor negociado" valor={brl(p.negociado)} destaque />
        <Kpi rotulo="Total para o cliente" valor={brl(p.totalCliente)} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <SoLeitura editar={edita}><ListaAmbientes negocio={negocio} autor={perfil.nome} markup={parametros.markup} travada={travada} /></SoLeitura>
          <PainelVersoes negocio={negocio} />
          {p.negociado > 0 ? <Cronograma parcelas={parcelas} contas={config.contas} avisoPedido={entradaDepoisDoPedido(parcelas, negocio.pagamento.dataPedidoFabrica)} /> : null}
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <fieldset disabled={travada || !edita} className="flex min-w-0 flex-col gap-4">
            <ControlesProposta negocio={negocio} perfil={perfil} p={p} />
            <PainelPagamento negocio={negocio} p={p} contas={config.contas} parametros={parametros} autor={perfil.nome} perfil={perfil} />
          </fieldset>
          {pode(perfil, 'dre') ? <PainelDre dre={dre} /> : null}
        </div>
      </div>
    </section>
  );
}
