/**
 * DMC:    FTT-30-20-30-400A
 * Título: Comercial › Negócio › Resumo da proposta e do projeto
 * BREX:   FTT-00-00-00-022A
 */
import { Link } from 'react-router-dom';
import { Botao, Etiqueta, Painel } from '@/components/ui';
import { brl, data } from '@/lib/formato';
import type { Cliente, Negocio, PedidoAprovacao } from '../../00-base/schemas';
import { calcularProposta } from '../../30-negociacao/logic';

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

export function ResumoLateral({ negocio, cliente }: { readonly negocio: Negocio; readonly cliente: Cliente | undefined }) {
  const ativos = negocio.ambientes.filter((a) => a.ativo);
  const p = ativos.length > 0 ? calcularProposta({ custos: ativos.map((a) => a.custoFabrica), descontoPct: negocio.descontoPct, parcelas: negocio.parcelasSaldo, comArquiteto: negocio.arquiteto !== '' }) : null;
  return (
    <div className="flex flex-col gap-4">
      <Painel titulo="Proposta atual">
        {p ? (
          <>
            <Linha rotulo="Tabela" valor={brl(p.tabela)} />
            <Linha rotulo={`Desconto ${negocio.descontoPct.toLocaleString('pt-BR')}%`} valor={`− ${brl(p.desconto)}`} />
            <Linha rotulo="Negociado" valor={brl(p.negociado)} forte />
            <EtiquetaAprovacao ap={negocio.aprovacao} />
          </>
        ) : <p className="text-sm text-texto-suave">Ainda sem proposta. Importe a pasta do PROMOB na mesa de negociação.</p>}
        <Link to={`/comercial/negocios/${negocio.id}/proposta`} className="mt-3 block"><Botao variante="secundario" className="w-full">Abrir mesa de negociação</Botao></Link>
      </Painel>
      <Painel titulo="Pessoas">
        <Linha rotulo="Cliente" valor={cliente?.nome ?? '—'} />
        <Linha rotulo="Vendedora" valor={negocio.vendedora} />
        <Linha rotulo="Projetista" valor={negocio.projetista || '—'} />
        <Linha rotulo="Captação" valor={negocio.captacao === negocio.arquiteto ? `${negocio.captacao} (arquiteto)` : negocio.captacao} />
        <Linha rotulo="Arquiteto" valor={negocio.arquiteto || '—'} />
        <Linha rotulo="Próximo contato" valor={data(negocio.proximoContato)} />
        <Linha rotulo="Projeto" valor={negocio.versaoProjeto > 0 ? `R${negocio.versaoProjeto}` : 'Sem projeto'} />
      </Painel>
    </div>
  );
}
