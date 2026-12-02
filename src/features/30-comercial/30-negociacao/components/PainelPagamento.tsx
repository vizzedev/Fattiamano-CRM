/**
 * DMC:    FTT-30-30-50-400A
 * Título: Comercial › Negociação › Configuração do pagamento
 * BREX:   FTT-00-00-00-022A
 */
import type { ReactNode } from 'react';
import { Painel } from '@/components/ui';
import { brl } from '@/lib/formato';
import { ajustarPagamento } from '../../00-base/acoes-negocio';
import type { ContaBancaria, Negocio } from '../../00-base/schemas';
import { MAX_PARCELAS, type Parametros, type Proposta } from '../logic';
import { MAX_VEZES_ENTRADA } from '../pagamento';

const SELECT = 'h-10 w-full rounded-lg border border-borda bg-superficie px-2 text-sm';
const VEZES = ['À vista na assinatura', 'Assinatura + 30 dias', 'Assinatura + 30 + 60 dias', 'Assinatura + 30, 60 e 90 dias'];

function Rotulo({ texto, children }: { readonly texto: string; readonly children: ReactNode }) {
  return <label className="flex flex-col gap-1 text-xs text-texto-suave">{texto}{children}</label>;
}

function SelectConta({ valor, contas, aoMudar, rotulo }: { readonly valor: string; readonly contas: readonly ContaBancaria[]; readonly aoMudar: (id: string) => void; readonly rotulo: string }) {
  return (
    <Rotulo texto={rotulo}>
      <select value={valor} onChange={(e) => aoMudar(e.currentTarget.value)} className={SELECT}>
        {contas.map((c) => <option key={c.id} value={c.id}>{c.apelido}</option>)}
      </select>
    </Rotulo>
  );
}

function BlocoEntrada({ negocio, p, contas }: { readonly negocio: Negocio; readonly p: Proposta; readonly contas: readonly ContaBancaria[] }) {
  const plano = negocio.pagamento;
  const mudar = ajustarPagamento.bind(null, negocio.id);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Rotulo texto={`Entrada (custo de fábrica: ${brl(p.custoFabrica)})`}>
        <input type="number" min={0} step={100} value={plano.entradaValor ?? p.entrada} className={`${SELECT} tabular-nums`}
          onChange={(e) => mudar({ entradaValor: Math.max(0, Number(e.currentTarget.value)) })} />
      </Rotulo>
      <Rotulo texto="Dividir a entrada">
        <select value={plano.entradaVezes} onChange={(e) => mudar({ entradaVezes: Number(e.currentTarget.value) })} className={SELECT}>
          {VEZES.slice(0, MAX_VEZES_ENTRADA).map((t, i) => <option key={t} value={i + 1}>{i + 1}× ({t})</option>)}
        </select>
      </Rotulo>
      <Rotulo texto="Data prevista do pedido à fábrica">
        <input type="date" value={plano.dataPedidoFabrica} onChange={(e) => mudar({ dataPedidoFabrica: e.currentTarget.value })} className={SELECT} />
      </Rotulo>
      <SelectConta rotulo="Conta da entrada" valor={plano.contaEntradaId} contas={contas} aoMudar={(id) => mudar({ contaEntradaId: id })} />
    </div>
  );
}

function BlocoSaldo({ negocio, p, contas, parametros }: { readonly negocio: Negocio; readonly p: Proposta; readonly contas: readonly ContaBancaria[]; readonly parametros: Parametros }) {
  const plano = negocio.pagamento;
  const mudar = ajustarPagamento.bind(null, negocio.id);
  const taxa = plano.modalidade === 'cartao' ? parametros.taxaCartaoPct : parametros.jurosMensalPct;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Rotulo texto="Modalidade do saldo">
        <select value={plano.modalidade} onChange={(e) => mudar({ modalidade: e.currentTarget.value === 'cartao' ? 'cartao' : 'pix' })} className={SELECT}>
          <option value="pix">Parcelamento direto (Pix)</option>
          <option value="cartao">Cartão de crédito</option>
        </select>
      </Rotulo>
      <Rotulo texto={`Parcelas (até ${parametros.parcelasSemJuros}× sem juros)`}>
        <select value={plano.parcelasSaldo} onChange={(e) => mudar({ parcelasSaldo: Number(e.currentTarget.value) })} className={SELECT}>
          {Array.from({ length: MAX_PARCELAS }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}× {n <= parametros.parcelasSemJuros ? 'sem juros' : `com ${taxa.toLocaleString('pt-BR')}% a.m.`}</option>)}
        </select>
      </Rotulo>
      <Rotulo texto="Dia do vencimento">
        <input type="number" min={1} max={28} value={plano.diaVencimento} onChange={(e) => mudar({ diaVencimento: Math.min(28, Math.max(1, Math.round(Number(e.currentTarget.value)))) })} className={SELECT} />
      </Rotulo>
      <SelectConta rotulo="Conta das parcelas" valor={plano.contaSaldoId} contas={contas} aoMudar={(id) => mudar({ contaSaldoId: id })} />
      <p className="text-sm tabular-nums sm:col-span-2">Saldo {brl(p.saldo)} em {plano.parcelasSaldo}× de <strong>{brl(p.valorParcela)}</strong>{p.juros > 0 ? ` (juros ${brl(p.juros)})` : ''}</p>
    </div>
  );
}

export function PainelPagamento(props: { readonly negocio: Negocio; readonly p: Proposta; readonly contas: readonly ContaBancaria[]; readonly parametros: Parametros }) {
  return (
    <Painel titulo="Pagamento">
      <h3 className="mb-2 text-xs font-semibold tracking-wide text-primaria uppercase">1. Entrada até o pedido à fábrica</h3>
      <BlocoEntrada {...props} />
      <h3 className="mt-5 mb-2 text-xs font-semibold tracking-wide text-primaria uppercase">2. Saldo</h3>
      <BlocoSaldo {...props} />
    </Painel>
  );
}
