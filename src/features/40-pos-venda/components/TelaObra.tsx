/**
 * DMC:    FTT-40-20-10-400A
 * Título: Pós-venda › Obra › Ficha da obra no pós-venda (resumo, fábrica, montagem e entrega)
 * BREX:   FTT-00-00-00-022A
 */
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { brl, data } from '@/lib/formato';
import { cobertura, proximaEtapa } from '../logic';
import { ROTULO_ETAPA_POS, type Obra } from '../schemas';
import { avancarEtapa, useObra } from '../store';
import { AvisoExemplo } from './AvisoExemplo';
import { EntregaPosObra } from './EntregaPosObra';
import { MontagemAmbientes } from './MontagemAmbientes';
import { PedidosFabrica } from './PedidosFabrica';

function Numero({ rotulo, valor, detalhe }: { readonly rotulo: string; readonly valor: string; readonly detalhe?: string }) {
  return (
    <div className="clay min-w-0 rounded-2xl px-4 py-3">
      <p className="text-[11px] font-semibold tracking-wide text-texto-suave uppercase">{rotulo}</p>
      <p className="mt-0.5 text-lg font-semibold tabular-nums">{valor}</p>
      {detalhe ? <p className="text-xs text-texto-suave">{detalhe}</p> : null}
    </div>
  );
}

function Cabecalho({ obra }: { readonly obra: Obra }) {
  const seguinte = proximaEtapa(obra.etapa);
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <Link to="/pos-venda" className="inline-flex items-center gap-1 text-xs text-texto-suave hover:text-primaria"><ArrowLeft size={13} aria-hidden /> Funil do pós-venda</Link>
        <h1 className="mt-1 text-xl font-semibold">{obra.cliente}</h1>
        <p className="text-sm text-texto-suave"><span className="font-mono">{obra.codigo}</span> · {obra.cidade} · vendedora {obra.vendedora} · projetista {obra.projetista}{obra.arquiteto ? ` · ${obra.arquiteto}` : ''}</p>
      </div>
      <div className="flex flex-col items-start gap-1.5 sm:items-end">
        <span className="rounded-full bg-petroleo/15 px-3 py-1 text-xs font-semibold text-petroleo">{ROTULO_ETAPA_POS[obra.etapa]}</span>
        {seguinte !== obra.etapa ? (
          <button type="button" onClick={() => avancarEtapa(obra.id)} className="clay-primario inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold">
            Passar para {ROTULO_ETAPA_POS[seguinte]} <ArrowRight size={13} aria-hidden />
          </button>
        ) : null}
      </div>
    </header>
  );
}

export function TelaObra() {
  const { id } = useParams();
  const obra = useObra(id);
  if (!obra) {
    return <section className="clay mx-auto max-w-3xl rounded-3xl p-6"><h1 className="text-lg font-semibold">Obra não encontrada</h1><Link to="/pos-venda" className="text-sm text-primaria">Voltar ao funil</Link></section>;
  }
  const c = cobertura(obra);
  return (
    <section className="flex flex-col gap-4">
      <Cabecalho obra={obra} />
      <AvisoExemplo />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Numero rotulo="Contrato" valor={brl(obra.valorContrato)} detalhe={`assinado ${data(obra.assinadoEm)}`} />
        <Numero rotulo="Entrada" valor={brl(obra.entrada)} detalhe={`${obra.entradaPagas} de ${obra.entradaVezes} parcela${obra.entradaVezes === 1 ? '' : 's'} paga${obra.entradaPagas === 1 ? '' : 's'}`} />
        <Numero rotulo="Custo de fábrica" valor={brl(obra.custoFabrica)} detalhe={`entrada cobre ${c.pct}%`} />
        <Numero rotulo="Saldo do cliente" valor={brl(obra.valorContrato - obra.entrada)} detalhe={`${obra.saldoPagas} de ${obra.saldoVezes} parcelas pagas`} />
      </div>
      <PedidosFabrica obra={obra} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <MontagemAmbientes obra={obra} />
        <EntregaPosObra obra={obra} />
      </div>
    </section>
  );
}
