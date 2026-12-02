/**
 * DMC:    FTT-30-30-00-400A
 * Título: Comercial › Negociação › Mesa de negociação
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { Painel } from '@/components/ui';
import type { Perfil } from '@/features/10-acesso';
import { brl, num } from '@/lib/formato';
import { useComercial } from '../../00-base/store';
import { calcularProposta, type Proposta } from '../logic';
import { ControlesProposta } from './ControlesProposta';
import { ListaAmbientes } from './ListaAmbientes';

function Kpi({ rotulo, valor, destaque = false }: { readonly rotulo: string; readonly valor: string; readonly destaque?: boolean }) {
  return (
    <div className={`rounded-xl border p-3 ${destaque ? 'border-primaria bg-primaria-suave' : 'border-borda bg-superficie'}`}>
      <p className="text-xs text-texto-suave">{rotulo}</p>
      <p className="text-lg font-semibold tabular-nums">{valor}</p>
    </div>
  );
}

function Resultado({ p }: { readonly p: Proposta }) {
  const [visivel, setVisivel] = useState(false);
  const tom = p.margemPct < 10 ? 'text-erro' : p.margemPct < 20 ? 'text-alerta' : 'text-sucesso';
  const botao = (
    <button type="button" onClick={() => setVisivel(!visivel)} className="flex items-center gap-1 text-xs font-medium text-primaria" aria-expanded={visivel}>
      {visivel ? <EyeOff size={14} aria-hidden /> : <Eye size={14} aria-hidden />} {visivel ? 'Ocultar' : 'Mostrar'}
    </button>
  );
  if (!visivel) return <Painel titulo="Custo e margem (oculto)" acao={botao}><p className="text-sm text-texto-suave">Fica escondido para não aparecer na tela durante o atendimento.</p></Painel>;
  return (
    <Painel titulo="Custo e margem" acao={botao}>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <dt className="text-texto-suave">Custo de fábrica</dt><dd className="text-right tabular-nums">{brl(p.custoFabrica)}</dd>
        <dt className="text-texto-suave">Custos totais</dt><dd className="text-right tabular-nums">{brl(p.custosTotais)}</dd>
        <dt className="text-texto-suave">Lucro</dt><dd className="text-right font-semibold tabular-nums">{brl(p.lucro)}</dd>
        <dt className="text-texto-suave">Margem</dt><dd className={`text-right font-semibold tabular-nums ${tom}`}>{num(p.margemPct)}%</dd>
      </dl>
      <p className="mt-2 text-xs text-texto-suave">Frete 13% e montagem 17% sobre a fábrica; imposto 10%, operacional 15% e comissões sobre a venda.</p>
    </Painel>
  );
}

export function MesaNegociacao({ perfil }: { readonly perfil: Perfil }) {
  const { id } = useParams();
  const { negocios, clientes } = useComercial();
  const negocio = negocios.find((n) => n.id === id);
  if (!negocio) return <p className="text-texto-suave">Negócio não encontrado.</p>;
  const cliente = clientes.find((c) => c.id === negocio.clienteId);
  const ativos = negocio.ambientes.filter((a) => a.ativo).map((a) => a.custoFabrica);
  const p = calcularProposta({ custos: ativos, descontoPct: negocio.descontoPct, parcelas: negocio.parcelasSaldo, comArquiteto: negocio.arquiteto !== '' });
  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-4">
      <Link to={`/comercial/negocios/${negocio.id}`} className="flex items-center gap-1 text-sm text-texto-suave hover:text-texto"><ArrowLeft size={14} aria-hidden /> {cliente?.nome ?? 'Negócio'}</Link>
      <h1 className="text-2xl font-semibold">Mesa de negociação</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi rotulo="Valor de tabela" valor={brl(p.tabela)} />
        <Kpi rotulo="Desconto" valor={brl(p.desconto)} />
        <Kpi rotulo="Valor negociado" valor={brl(p.negociado)} destaque />
        <Kpi rotulo="Total para o cliente" valor={brl(p.totalCliente)} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <ListaAmbientes negocio={negocio} autor={perfil.nome} />
        <div className="flex flex-col gap-4">
          <ControlesProposta negocio={negocio} perfil={perfil} p={p} />
          <Resultado p={p} />
        </div>
      </div>
    </section>
  );
}
