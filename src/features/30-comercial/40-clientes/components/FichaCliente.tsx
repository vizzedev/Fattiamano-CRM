/**
 * DMC:    FTT-30-40-10-400A
 * Título: Comercial › Clientes › Ficha do cliente
 * BREX:   FTT-00-00-00-022A
 */
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Etiqueta, Painel } from '@/components/ui';
import { brl, data } from '@/lib/formato';
import { ROTULO_ETAPA, ROTULO_ORIGEM, type Negocio } from '../../00-base/schemas';
import { useComercial } from '../../00-base/store';
import { PARAMETROS_PADRAO } from '../../30-negociacao/logic';

function CartaoNegocioCliente({ n }: { readonly n: Negocio }) {
  const tabela = n.ambientes.filter((a) => a.ativo).reduce((s, a) => s + a.custoFabrica, 0) * PARAMETROS_PADRAO.markup;
  return (
    <Link to={`/comercial/negocios/${n.id}`} className="block rounded-xl border border-borda bg-superficie p-4 hover:border-primaria">
      <p className="flex items-center justify-between gap-2">
        <Etiqueta tom={n.tipo === 'planejados' ? 'primaria' : 'petroleo'}>{n.tipo === 'planejados' ? 'Planejados' : 'Móveis soltos'}</Etiqueta>
        <span className="text-xs text-texto-suave">contrato próprio</span>
      </p>
      <p className="mt-2 font-medium">{n.titulo}</p>
      <p className="text-sm text-texto-suave">{n.situacao === 'aberto' ? ROTULO_ETAPA[n.etapa] : n.situacao} · {n.vendedora}</p>
      <p className="mt-2 text-sm tabular-nums">{tabela > 0 ? `Tabela ${brl(tabela)}` : 'Sem proposta ainda'}</p>
      <p className="text-xs text-texto-suave">Próximo contato {data(n.proximoContato)}</p>
    </Link>
  );
}

export function FichaCliente() {
  const { id } = useParams();
  const { clientes, negocios } = useComercial();
  const cliente = clientes.find((c) => c.id === id);
  if (!cliente) return <p className="text-texto-suave">Cliente não encontrado.</p>;
  const doCliente = negocios.filter((n) => n.clienteId === cliente.id);
  const dados = [['Telefone', cliente.telefone], ['E-mail', cliente.email || '—'], ['CPF/CNPJ', cliente.documento || '—'], ['Endereço da obra', cliente.endereco || '—'], ['Origem', ROTULO_ORIGEM[cliente.origem]]] as const;
  return (
    <section className="mx-auto flex max-w-5xl flex-col gap-4">
      <Link to="/comercial/clientes" className="flex items-center gap-1 text-sm text-texto-suave hover:text-texto"><ArrowLeft size={14} aria-hidden /> Clientes</Link>
      <h1 className="text-2xl font-semibold">{cliente.nome}</h1>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Painel titulo="Dados">
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
            {dados.map(([k, v]) => <div key={k} className="contents"><dt className="text-texto-suave">{k}</dt><dd>{v}</dd></div>)}
          </dl>
        </Painel>
        <div className="grid gap-3 sm:grid-cols-2">
          {doCliente.map((n) => <CartaoNegocioCliente key={n.id} n={n} />)}
        </div>
      </div>
    </section>
  );
}
