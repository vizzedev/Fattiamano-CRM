/**
 * DMC:    FTT-30-60-30-400A
 * Título: Comercial › Documentos › Orçamento para o cliente (impressão em PDF)
 * BREX:   FTT-00-00-00-022A
 */
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { Botao } from '@/components/ui';
import { papelAprovaDesconto, type Perfil } from '@/features/10-acesso';
import { brl, data } from '@/lib/formato';
import type { Ambiente, Cliente, Configuracao, Negocio } from '../../00-base/schemas';
import { descontoLiberado, rotuloVersao } from '../../00-base/logic';
import { clienteDe, hoje, useComercial } from '../../00-base/store';
import { emDias } from '../../00-base/acoes-agenda';
import { parametrosDoNegocio, propostaDoNegocio } from '../../30-negociacao/doNegocio';
import type { Proposta } from '../../30-negociacao/logic';
import { cronograma } from '../../30-negociacao/pagamento';
import { corDoAmbiente } from '../cores';
import { dataPorExtenso } from '../logic';

function Cabecalho({ cliente, negocio, config }: { readonly cliente: Cliente; readonly negocio: Negocio; readonly config: Configuracao }) {
  // Quando quem trouxe o cliente é o próprio arquiteto, o nome aparece uma vez só.
  const mesmo = negocio.arquiteto !== '' && negocio.arquiteto === negocio.captacao;
  const linhas = [
    ['Cliente', cliente.nome], ['Endereço da obra', cliente.enderecoObra || '—'],
    ...(negocio.tipo === 'planejados' ? [['Projetista', negocio.projetista || '—']] : []),
    ...(mesmo ? [['Arquiteto(a)', negocio.arquiteto]] : [['Captação', negocio.captacao], ...(negocio.arquiteto ? [['Arquiteto(a)', negocio.arquiteto]] : [])]),
  ];
  return (
    <header className="sem-quebra">
      <div className="flex items-start justify-between gap-6 rounded-t-xl bg-[#383D4B] px-4 sm:px-8 py-6 text-white">
        <img src="/marca/logo-branco.png" alt="Fattiamano" className="h-8 shrink-0 sm:h-10" />
        <p className="min-w-0 text-right text-[11px] leading-snug break-words opacity-90">{config.empresa.razaoSocial}<br />{config.empresa.enderecoLoja}</p>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#E7DDD3] bg-[#FFFEF8] px-4 sm:px-8 py-6">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[12px]">
          {linhas.map(([k, v]) => <div key={k} className="contents"><dt className="text-zinc-500">{k}</dt><dd className="font-medium">{v}</dd></div>)}
        </dl>
        <div className="text-right">
          <p className="text-[11px] tracking-[0.2em] text-[#BB5929] uppercase">Orçamento{negocio.versaoProjeto > 0 ? ` · ${rotuloVersao(negocio.versaoProjeto)}` : ''}</p>
          <p className="text-[12px] text-zinc-500">{dataPorExtenso(hoje())}</p>
        </div>
      </div>
    </header>
  );
}

function CartaoAmbiente({ a, valor }: { readonly a: Ambiente; readonly valor: number }) {
  const linhas = [['Cor', a.cor], ['Puxador', a.puxador], ['Ferragem', a.ferragem], ['Observação', a.observacao]].filter(([, v]) => v && v.trim() !== '' && v.trim() !== '-');
  return (
    <div className="sem-quebra flex overflow-hidden rounded-lg border border-[#E7DDD3]">
      <span className="w-1.5 shrink-0" style={{ background: corDoAmbiente(a.nome) }} aria-hidden />
      <div className="flex-1 px-4 py-3">
        <p className="mb-1.5 flex items-baseline justify-between gap-4"><span className="text-[14px] font-semibold">{a.nome}</span><span className="text-[14px] font-semibold tabular-nums">{brl(valor)}</span></p>
        <dl className="grid grid-cols-[90px_1fr] gap-x-3 gap-y-0.5 text-[11.5px] leading-snug">
          {linhas.map(([k, v]) => <div key={k} className="contents"><dt className="text-zinc-500">{k}</dt><dd>{v}</dd></div>)}
        </dl>
      </div>
    </div>
  );
}

function Totais({ p, negocio, config }: { readonly p: Proposta; readonly negocio: Negocio; readonly config: Configuracao }) {
  return (
    <div className="rounded-lg bg-[#FFFEF8] p-5 text-[12.5px]">
      <p className="flex justify-between"><span className="text-zinc-500">{negocio.tipo === 'soltos' ? 'Valor dos itens' : 'Valor dos ambientes'}</span><span className="tabular-nums">{brl(p.tabela)}</span></p>
      {p.desconto > 0 ? <p className="flex justify-between"><span className="text-zinc-500">Condição especial</span><span className="tabular-nums">− {brl(p.desconto)}</span></p> : null}
      {p.juros > 0 ? <p className="flex justify-between"><span className="text-zinc-500">{negocio.pagamento.modalidade === 'cartao' ? 'Taxa do cartão' : 'Juros do parcelamento'}</span><span className="tabular-nums">+ {brl(p.juros)}</span></p> : null}
      <p className="mt-2 flex items-baseline justify-between border-t border-[#E7DDD3] pt-2"><span className="font-semibold">Total a pagar</span><span className="text-xl font-bold text-[#BB5929] tabular-nums">{brl(p.totalCliente)}</span></p>
      <p className="mt-3 text-[11px] text-zinc-500">Orçamento válido por {config.prazos.validadeOrcamentoDias} dias, até {data(emDias(config.prazos.validadeOrcamentoDias))}. Entrega da mercadoria em {config.prazos.entregaDias} dias e montagem em {config.prazos.conclusaoMontagemDias} dias.</p>
    </div>
  );
}

function textoSaldo(p: Proposta, negocio: Negocio, parcelas: number): string {
  const cartao = negocio.pagamento.modalidade === 'cartao';
  const forma = cartao ? 'no cartão de crédito' : 'no Pix';
  const juros = p.juros > 0 ? '' : ' sem juros';
  const dia = cartao ? '' : `, todo dia ${negocio.pagamento.diaVencimento}`;
  return `${parcelas}× de ${brl(p.valorParcela)} ${forma}${juros}${dia}.`;
}

function Fechamento({ p, negocio, config }: { readonly p: Proposta; readonly negocio: Negocio; readonly config: Configuracao }) {
  const parcelas = cronograma(p, negocio.pagamento, hoje());
  const entrada = parcelas.filter((x) => x.grupo === 'entrada');
  const saldo = parcelas.filter((x) => x.grupo === 'saldo');
  return (
    <section className="sem-quebra mt-6 grid gap-4 md:grid-cols-2 print:grid-cols-2">
      <Totais p={p} negocio={negocio} config={config} />
      <div className="rounded-lg border border-[#E7DDD3] p-5 text-[12.5px]">
        <p className="mb-2 font-semibold">Forma de pagamento</p>
        <p>Entrada de <strong>{brl(p.entrada)}</strong>{entrada.length > 1 ? ` em ${entrada.length}× (até ${data(entrada[entrada.length - 1]?.vencimento ?? hoje())})` : ' na assinatura'}.</p>
        {saldo.length > 0 ? <p className="mt-1">Saldo em <strong>{textoSaldo(p, negocio, saldo.length)}</strong></p> : null}
      </div>
    </section>
  );
}

function Bloqueado({ negocioId, texto }: { readonly negocioId: string; readonly texto: string }) {
  return (
    <section className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-3">
      <Link to={`/comercial/negocios/${negocioId}/proposta`} className="flex items-center gap-1 text-sm text-texto-suave hover:text-texto"><ArrowLeft size={14} aria-hidden /> Mesa de negociação</Link>
      <p role="alert" className="clay rounded-2xl p-4 text-sm">{texto}</p>
    </section>
  );
}

export function TelaOrcamento({ perfil }: { readonly perfil: Perfil }) {
  const { id } = useParams();
  const { negocios, clientes, config } = useComercial();
  const negocio = negocios.find((n) => n.id === id);
  const cliente = clienteDe(clientes, negocio?.clienteId);
  const p = negocio ? propostaDoNegocio(negocio, config.parametros) : null;
  if (!negocio || !cliente || !p) return <p className="text-texto-suave">Orçamento indisponível: o negócio precisa de ambientes.</p>;
  if (!negocio.contrato && !descontoLiberado(negocio, (pct) => papelAprovaDesconto(perfil.papel, pct))) {
    return <Bloqueado negocioId={negocio.id} texto={`O desconto de ${negocio.descontoPct.toLocaleString('pt-BR')}% está fora da sua alçada e ainda não foi aprovado. Peça a aprovação na mesa antes de entregar o orçamento ao cliente.`} />;
  }
  const ativos = negocio.ambientes.filter((a) => a.ativo);
  const zerados = ativos.filter((a) => a.custoFabrica <= 0).map((a) => a.nome);
  if (zerados.length > 0) {
    return <Bloqueado negocioId={negocio.id} texto={`Sem valor: ${zerados.join(', ')}. Desmarque ${zerados.length === 1 ? 'esse ambiente' : 'esses ambientes'} na mesa ou importe o PROMOB de novo antes de gerar o orçamento.`} />;
  }
  const markup = parametrosDoNegocio(negocio, config.parametros).markup;
  return (
    <section className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to={`/comercial/negocios/${negocio.id}/proposta`} className="flex items-center gap-1 text-sm text-texto-suave hover:text-texto"><ArrowLeft size={14} aria-hidden /> Mesa de negociação</Link>
        <Botao onClick={() => window.print()}><Printer size={16} aria-hidden /> Imprimir ou salvar PDF</Botao>
      </div>
      <article className="tema-claro area-impressao mx-auto w-full max-w-[210mm] overflow-hidden rounded-xl border border-borda bg-white text-zinc-900">
        <Cabecalho cliente={cliente} negocio={negocio} config={config} />
        <div className="flex flex-col gap-3 px-4 py-6 sm:px-4 sm:px-8">
          {ativos.map((a) => <CartaoAmbiente key={a.id} a={a} valor={a.custoFabrica * markup} />)}
          <Fechamento p={p} negocio={negocio} config={config} />
          <p className="mt-4 text-center text-[10.5px] text-zinc-400">{config.empresa.cabecalho} · {config.empresa.cidade}</p>
        </div>
      </article>
    </section>
  );
}
