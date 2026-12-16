/**
 * DMC:    FTT-30-30-50-400A
 * Título: Comercial › Negociação › Configuração do pagamento
 * BREX:   FTT-00-00-00-022A
 */
import type { ReactNode } from 'react';
import { CampoMoeda, Painel } from '@/components/ui';
import { brl } from '@/lib/formato';
import { ajustarPagamento } from '../../00-base/acoes-negocio';
import { hoje } from '../../00-base/store';
import type { ContaBancaria, Negocio } from '../../00-base/schemas';
import { faixaDoVolume, MAX_PARCELAS_CARTAO, ROTULO_FAIXA_CARTAO, TABELA_CARTAO } from '../cartao';
import { MAX_PARCELAS, type Parametros, type Proposta } from '../logic';
import { MAX_VEZES_ENTRADA } from '../pagamento';
import type { Perfil } from '@/features/10-acesso';
import { CaixaForaDoPadrao } from './ExcecaoPagamento';

const SELECT = 'h-10 w-full min-w-0 clay-campo rounded-xl px-2 text-sm';
/** Texto curto para caber no campo; o detalhe das datas aparece no cronograma. */
const VEZES = ['1× à vista', '2× (ato + 30 dias)', '3× (ato + 30 + 60)', '4× (ato + 30, 60, 90)'];
const rotuloVezes = (n: number): string => VEZES[n - 1] ?? `${n}× (fora do padrão)`;

function Rotulo({ texto, children }: { readonly texto: string; readonly children: ReactNode }) {
  return <label className="flex min-w-0 flex-col justify-end gap-1 text-xs text-texto-suave"><span className="leading-tight text-balance">{texto}</span>{children}</label>;
}

function SelectConta({ valor, contas, aoMudar, rotulo }: { readonly valor: string; readonly contas: readonly ContaBancaria[]; readonly aoMudar: (id: string) => void; readonly rotulo: string }) {
  return (
    <Rotulo texto={rotulo}>
      {/* Conta que não existe mais (ou nunca foi escolhida) aparece como "A definir", igual ao contrato. */}
      <select value={contas.some((c) => c.id === valor) ? valor : ''} onChange={(e) => aoMudar(e.currentTarget.value)} className={SELECT}>
        <option value="">A definir</option>
        {contas.map((c) => <option key={c.id} value={c.id}>{c.apelido}</option>)}
      </select>
    </Rotulo>
  );
}

interface PropsBloco {
  readonly negocio: Negocio;
  readonly p: Proposta;
  readonly contas: readonly ContaBancaria[];
  readonly parametros: Parametros;
  readonly autor: string;
  readonly perfil: Perfil;
}

function AvisosEntrada({ negocio }: Pick<PropsBloco, 'negocio'>) {
  const plano = negocio.pagamento;
  const avisos = [
    plano.dataPedidoFabrica && plano.dataPedidoFabrica < hoje() && !negocio.contrato ? 'A data do pedido à fábrica já passou.' : '',
  ].filter(Boolean);
  if (avisos.length === 0) return null;
  return <div role="alert" className="flex flex-col gap-1 rounded-xl bg-alerta/10 p-2.5 text-xs text-alerta sm:col-span-2">{avisos.map((a) => <p key={a}>{a}</p>)}</div>;
}

function BlocoEntrada({ negocio, p, contas, autor }: PropsBloco) {
  const plano = negocio.pagamento;
  const mudar = (m: Partial<Negocio['pagamento']>) => ajustarPagamento(negocio.id, m, autor);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <p className="text-xs text-texto-suave sm:col-span-2">Custo de fábrica: <strong className="text-texto tabular-nums">{brl(p.custoFabrica)}</strong></p>
      <Rotulo texto="Entrada (R$)">
        <CampoMoeda valor={plano.entradaValor ?? p.entrada} className="h-10 text-sm"
          aoMudar={(v) => { if (!Number.isNaN(v)) mudar({ entradaValor: Math.max(0, v) }); }} />
      </Rotulo>
      <Rotulo texto="Dividir a entrada">
        <select value={plano.entradaVezes} onChange={(e) => mudar({ entradaVezes: Number(e.currentTarget.value) })} className={SELECT}>
          {Array.from({ length: MAX_VEZES_ENTRADA }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{rotuloVezes(n)}</option>)}
        </select>
      </Rotulo>
      <Rotulo texto="Pedido à fábrica (previsão)">
        <input type="date" min={hoje()} value={plano.dataPedidoFabrica} onChange={(e) => mudar({ dataPedidoFabrica: e.currentTarget.value })} className={SELECT} />
      </Rotulo>
      <SelectConta rotulo="Conta da entrada" valor={plano.contaEntradaId} contas={contas} aoMudar={(id) => mudar({ contaEntradaId: id })} />
      <AvisosEntrada negocio={negocio} />
    </div>
  );
}

/** Texto de cada opção de parcelas: sem juros, juros do Pix ou taxa do cartão. */
function opcoesParcelas(cartao: boolean, parametros: Parametros, semJuros: boolean): { readonly n: number; readonly texto: string }[] {
  if (cartao) {
    const taxas = TABELA_CARTAO[faixaDoVolume(parametros.volumeCartaoMensal)];
    return taxas.map((t, i) => ({ n: i + 1, texto: `${i + 1}× · taxa ${t.toLocaleString('pt-BR')}%` }));
  }
  const juros = parametros.jurosMensalPct.toLocaleString('pt-BR');
  return Array.from({ length: MAX_PARCELAS }, (_, i) => i + 1).map((n) => ({ n, texto: `${n}× ${n <= parametros.parcelasSemJuros ? 'sem juros' : semJuros ? 'sem juros (fora do padrão)' : `com ${juros}% a.m.`}` }));
}

function BlocoSaldo({ negocio, p, contas, parametros, autor }: PropsBloco) {
  const plano = negocio.pagamento;
  const mudar = (m: Partial<Negocio['pagamento']>) => ajustarPagamento(negocio.id, m, autor);
  const cartao = plano.modalidade === 'cartao';
  const parcelas = cartao ? Math.min(plano.parcelasSaldo, MAX_PARCELAS_CARTAO) : plano.parcelasSaldo;
  const faixa = faixaDoVolume(parametros.volumeCartaoMensal);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Rotulo texto="Modalidade do saldo">
        <select value={plano.modalidade} className={SELECT}
          onChange={(e) => (e.currentTarget.value === 'cartao' ? mudar({ modalidade: 'cartao', parcelasSaldo: Math.min(plano.parcelasSaldo, MAX_PARCELAS_CARTAO) }) : mudar({ modalidade: 'pix' }))}>
          <option value="pix">Pix (direto com a loja)</option>
          <option value="cartao">Cartão de crédito</option>
        </select>
      </Rotulo>
      <Rotulo texto={cartao ? 'Parcelas no cartão' : `Parcelas (até ${parametros.parcelasSemJuros}× sem juros)`}>
        <select value={parcelas} onChange={(e) => mudar({ parcelasSaldo: Number(e.currentTarget.value) })} className={SELECT}>
          {opcoesParcelas(cartao, parametros, plano.semJurosForaDoPadrao === true).map((o) => <option key={o.n} value={o.n}>{o.texto}</option>)}
        </select>
      </Rotulo>
      <Rotulo texto="Dia do vencimento">
        <input type="number" min={1} max={28} value={plano.diaVencimento} onChange={(e) => mudar({ diaVencimento: Math.min(28, Math.max(1, Math.round(Number(e.currentTarget.value)))) })} className={SELECT} />
      </Rotulo>
      {cartao ? <div aria-hidden /> : <SelectConta rotulo="Conta das parcelas" valor={plano.contaSaldoId} contas={contas} aoMudar={(id) => mudar({ contaSaldoId: id })} />}
      {!cartao && parcelas > parametros.parcelasSemJuros ? (
        <label className="flex items-start gap-2 text-sm sm:col-span-2">
          <input type="checkbox" checked={plano.semJurosForaDoPadrao === true} onChange={(e) => mudar({ semJurosForaDoPadrao: e.currentTarget.checked })} className="mt-0.5 h-4 w-4 shrink-0 accent-primaria" />
          <span>Sem juros nas {parcelas} parcelas <span className="text-xs text-texto-suave">(fora do padrão: precisa de aprovação)</span></span>
        </label>
      ) : null}
      <p className="text-sm tabular-nums sm:col-span-2">Saldo {brl(p.saldo)} em {parcelas}× de <strong>{brl(p.valorParcela)}</strong>{p.juros > 0 ? ` (${cartao ? 'taxa do cartão' : 'juros'} ${brl(p.juros)})` : ''}</p>
      {cartao ? <p className="text-xs text-texto-suave sm:col-span-2">Tabela da faixa {ROTULO_FAIXA_CARTAO[faixa]}. A faixa muda em Parâmetros.</p> : null}
    </div>
  );
}

export function PainelPagamento(props: PropsBloco) {
  return (
    <Painel titulo="Pagamento">
      <h3 className="mb-2 text-xs font-semibold tracking-wide text-primaria uppercase">1. Entrada até o pedido à fábrica</h3>
      <BlocoEntrada {...props} />
      <h3 className="mt-5 mb-2 text-xs font-semibold tracking-wide text-primaria uppercase">2. Saldo</h3>
      <BlocoSaldo {...props} />
      <div className="mt-4 grid"><CaixaForaDoPadrao negocio={props.negocio} p={props.p} parametros={props.parametros} perfil={props.perfil} /></div>
    </Painel>
  );
}
