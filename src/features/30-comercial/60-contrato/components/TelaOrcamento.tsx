/**
 * DMC:    FTT-30-60-30-400A
 * Título: Comercial › Documentos › Orçamento para o cliente (impressão em PDF)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { Botao } from '@/components/ui';
import { papelAprovaDesconto, type Perfil } from '@/features/10-acesso';
import { brl, data } from '@/lib/formato';
import type { Ambiente, Cliente, Configuracao, Negocio } from '../../00-base/schemas';
import { descontoLiberado, rotuloVersao } from '../../00-base/logic';
import { clienteDe, hoje, useComercial } from '../../00-base/store';
import { emDias } from '../../00-base/acoes-agenda';
import { pagamentoLiberadoDoNegocio, parametrosDoNegocio, propostaDoNegocio } from '../../30-negociacao/doNegocio';
import type { Proposta } from '../../30-negociacao/logic';
import { cronograma } from '../../30-negociacao/pagamento';
import { corDoAmbiente } from '../cores';
import { amostrasNoTexto, CORES_DE_PARTIDA, type CorDePlanejados } from '../../90-promob/cores';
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
      <div className="flex flex-col items-start justify-between gap-3 rounded-t-xl bg-[#383D4B] px-4 py-6 text-white sm:flex-row sm:gap-6 sm:px-8 print:flex-row">
        <img src="/marca/logo-branco.png" alt="Fattiamano" className="h-8 shrink-0 sm:h-10" />
        <p className="min-w-0 text-[11px] leading-snug opacity-90 sm:text-right print:text-right">{config.empresa.razaoSocial}<br />{config.empresa.enderecoLoja}</p>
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

type Modo = 'detalhado' | 'compacto';

function Amostras({ cores }: { readonly cores: readonly CorDePlanejados[] }) {
  if (cores.length === 0) return null;
  return (
    <span className="mr-1.5 inline-flex gap-1 align-[-2px]">
      {cores.map((c) => <span key={c.codigo} title={c.nome} className="inline-block h-3.5 w-3.5 rounded-sm border border-black/10" style={{ background: c.hex }} />)}
    </span>
  );
}

function CartaoAmbiente({ a, valor, catalogo }: { readonly a: Ambiente; readonly valor: number; readonly catalogo: readonly CorDePlanejados[] }) {
  const linhas = [['Cor', a.cor], ['Puxador', a.puxador], ['Ferragem', a.ferragem], ['Observação', a.observacao]].filter(([, v]) => v && v.trim() !== '' && v.trim() !== '-');
  return (
    <div className="sem-quebra flex overflow-hidden rounded-lg border border-[#E7DDD3]">
      <span className="w-1.5 shrink-0" style={{ background: corDoAmbiente(a.nome) }} aria-hidden />
      <div className="flex-1 px-4 py-3">
        <p className="mb-1.5 flex items-baseline justify-between gap-4"><span className="text-[14px] font-semibold">{a.nome}</span><span className="text-[14px] font-semibold tabular-nums">{brl(valor)}</span></p>
        <dl className="grid grid-cols-[90px_1fr] gap-x-3 gap-y-0.5 text-[11.5px] leading-snug">
          {linhas.map(([k, v]) => <div key={k} className="contents"><dt className="text-zinc-500">{k}</dt><dd>{k === 'Cor' ? <Amostras cores={amostrasNoTexto(v ?? '', catalogo)} /> : null}{v}</dd></div>)}
        </dl>
      </div>
    </div>
  );
}

/** Compacto: só o nome e o valor de cada ambiente, numa tabela. */
function ListaCompacta({ ambientes, markup }: { readonly ambientes: readonly Ambiente[]; readonly markup: number }) {
  return (
    <table className="sem-quebra w-full text-[12.5px]">
      <thead><tr className="border-b border-[#E7DDD3] text-left text-[11px] text-zinc-500"><th className="py-1.5 font-normal">Ambiente</th><th className="py-1.5 text-right font-normal">Valor</th></tr></thead>
      <tbody>
        {ambientes.map((a) => (
          <tr key={a.id} className="border-b border-[#F1EBE4]">
            <td className="py-1.5"><span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: corDoAmbiente(a.nome) }} aria-hidden />{a.nome}</td>
            <td className="py-1.5 text-right tabular-nums">{brl(a.custoFabrica * markup)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function EscolhaModo({ modo, mudar }: { readonly modo: Modo; readonly mudar: (m: Modo) => void }) {
  const opcoes: readonly (readonly [Modo, string])[] = [['detalhado', 'Detalhado'], ['compacto', 'Compacto']];
  return (
    <div role="radiogroup" aria-label="Formato do orçamento" className="clay flex rounded-xl p-1 text-sm">
      {opcoes.map(([m, r]) => (
        <button key={m} type="button" role="radio" aria-checked={modo === m} onClick={() => mudar(m)} className={`rounded-lg px-3 py-1.5 ${modo === m ? 'bg-primaria text-white' : 'text-texto-suave hover:text-texto'}`}>{r}</button>
      ))}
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

/** O que impede o orçamento de sair (desconto, pagamento fora do padrão ou ambiente sem valor); vazio quando pode. */
function impedimento(negocio: Negocio, perfil: Perfil, config: Configuracao): string {
  if (!negocio.contrato && !descontoLiberado(negocio, (pct) => papelAprovaDesconto(perfil.papel, pct))) {
    return `O desconto de ${negocio.descontoPct.toLocaleString('pt-BR')}% está fora da sua alçada e ainda não foi aprovado. Peça a aprovação na mesa antes de entregar o orçamento ao cliente.`;
  }
  if (!pagamentoLiberadoDoNegocio(negocio, config.parametros, perfil.papel)) {
    return 'A condição de pagamento está fora do padrão e ainda não foi aprovada. Peça a aprovação na mesa antes de entregar o orçamento ao cliente.';
  }
  const zerados = negocio.ambientes.filter((a) => a.ativo && a.custoFabrica <= 0).map((a) => a.nome);
  if (zerados.length > 0) {
    return `Sem valor: ${zerados.join(', ')}. Desmarque ${zerados.length === 1 ? 'esse ambiente' : 'esses ambientes'} na mesa ou importe o PROMOB de novo antes de gerar o orçamento.`;
  }
  return '';
}

export function TelaOrcamento({ perfil }: { readonly perfil: Perfil }) {
  const { id } = useParams();
  const { negocios, clientes, config } = useComercial();
  const negocio = negocios.find((n) => n.id === id);
  const cliente = clienteDe(clientes, negocio?.clienteId);
  const p = negocio ? propostaDoNegocio(negocio, config.parametros) : null;
  if (!negocio || !cliente || !p) return <p className="text-texto-suave">Orçamento indisponível: o negócio precisa de ambientes.</p>;
  const motivo = impedimento(negocio, perfil, config);
  if (motivo) return <Bloqueado negocioId={negocio.id} texto={motivo} />;
  return <Orcamento negocio={negocio} cliente={cliente} p={p} config={config} />;
}

interface PropsOrcamento {
  readonly negocio: Negocio;
  readonly cliente: Cliente;
  readonly p: Proposta;
  readonly config: Configuracao;
}

function Orcamento({ negocio, cliente, p, config }: PropsOrcamento) {
  const [modo, setModo] = useState<Modo>('detalhado');
  const ativos = negocio.ambientes.filter((a) => a.ativo);
  const markup = parametrosDoNegocio(negocio, config.parametros).markup;
  const catalogo = config.cores ?? CORES_DE_PARTIDA;
  return (
    <section className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to={`/comercial/negocios/${negocio.id}/proposta`} className="flex items-center gap-1 text-sm text-texto-suave hover:text-texto"><ArrowLeft size={14} aria-hidden /> Mesa de negociação</Link>
        <div className="flex flex-wrap items-center gap-2">
          <EscolhaModo modo={modo} mudar={setModo} />
          <Botao onClick={() => window.print()}><Printer size={16} aria-hidden /> Imprimir ou salvar PDF</Botao>
        </div>
      </div>
      <article className="tema-claro area-impressao mx-auto w-full max-w-[210mm] overflow-hidden rounded-xl border border-borda bg-white text-zinc-900">
        <Cabecalho cliente={cliente} negocio={negocio} config={config} />
        <div className="flex flex-col gap-3 px-4 py-6 sm:px-8">
          {modo === 'compacto'
            ? <ListaCompacta ambientes={ativos} markup={markup} />
            : ativos.map((a) => <CartaoAmbiente key={a.id} a={a} valor={a.custoFabrica * markup} catalogo={catalogo} />)}
          <Fechamento p={p} negocio={negocio} config={config} />
          <p className="mt-4 text-center text-[10.5px] text-zinc-400">{config.empresa.cabecalho} · {config.empresa.cidade}</p>
        </div>
      </article>
    </section>
  );
}
