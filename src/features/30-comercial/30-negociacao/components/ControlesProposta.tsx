/**
 * DMC:    FTT-30-30-30-400A
 * Título: Comercial › Negociação › Desconto, pagamento e alçada
 * BREX:   FTT-00-00-00-022A
 */
import { Botao, Etiqueta, Painel } from '@/components/ui';
import { alcadaNecessaria, papelAprovaDesconto, ROTULO_PAPEL, type Perfil } from '@/features/10-acesso';
import { brl } from '@/lib/formato';
import type { Negocio } from '../../00-base/schemas';
import { ajustarProposta, pedirAprovacao } from '../../00-base/store';
import { MAX_PARCELAS, PARAMETROS_PADRAO, type Proposta } from '../logic';

const MAX_DESCONTO = 30;

function SituacaoAlcada({ negocio, perfil }: { readonly negocio: Negocio; readonly perfil: Perfil }) {
  const nivel = alcadaNecessaria(negocio.descontoPct);
  const ap = negocio.aprovacao;
  if (papelAprovaDesconto(perfil.papel, negocio.descontoPct)) return <Etiqueta tom="sucesso">Dentro da sua alçada</Etiqueta>;
  if (ap && ap.descontoPct >= negocio.descontoPct && ap.situacao === 'aprovada') return <Etiqueta tom="sucesso">Aprovado por {ap.decididoPor}</Etiqueta>;
  if (ap?.situacao === 'pendente') return <Etiqueta tom="alerta">Aguardando {ROTULO_PAPEL[nivel].toLowerCase()}</Etiqueta>;
  return (
    <span className="flex flex-wrap items-center gap-2">
      {ap?.situacao === 'recusada' ? <Etiqueta tom="erro">Recusado: {ap.motivo}</Etiqueta> : null}
      <Botao className="h-8" onClick={() => pedirAprovacao(negocio.id, perfil.nome)}>Pedir aprovação ({ROTULO_PAPEL[nivel].toLowerCase()})</Botao>
    </span>
  );
}

export function ControlesProposta({ negocio, perfil, p }: { readonly negocio: Negocio; readonly perfil: Perfil; readonly p: Proposta }) {
  const opcoes = Array.from({ length: MAX_PARCELAS }, (_, i) => i + 1);
  return (
    <Painel titulo="Negociação">
      <label className="flex flex-col gap-2 text-sm">
        <span className="flex items-center justify-between"><span>Desconto</span><strong className="tabular-nums">{negocio.descontoPct.toLocaleString('pt-BR')}% · {brl(p.desconto)}</strong></span>
        <input type="range" min={0} max={MAX_DESCONTO} step={0.5} value={negocio.descontoPct} onChange={(e) => ajustarProposta(negocio.id, { descontoPct: Number(e.currentTarget.value) })} className="accent-primaria" />
        <span className="flex justify-between text-xs text-texto-suave"><span>0%</span><span>vendedora até 5%</span><span>gerente até 15%</span><span>{MAX_DESCONTO}%</span></span>
      </label>
      <div className="mt-3"><SituacaoAlcada negocio={negocio} perfil={perfil} /></div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg bg-fundo p-3 text-sm">
          <p className="text-xs text-texto-suave">Entrada (cobre o custo de fábrica)</p>
          <p className="text-lg font-semibold tabular-nums">{brl(p.entrada)}</p>
        </div>
        <label className="flex flex-col gap-1 rounded-lg bg-fundo p-3 text-sm">
          <span className="text-xs text-texto-suave">Saldo de {brl(p.saldo)} em</span>
          <select value={negocio.parcelasSaldo} onChange={(e) => ajustarProposta(negocio.id, { parcelasSaldo: Number(e.currentTarget.value) })} className="h-9 rounded-lg border border-borda bg-superficie px-2">
            {opcoes.map((n) => <option key={n} value={n}>{n}× {n <= PARAMETROS_PADRAO.parcelasSemJuros ? 'sem juros' : `com ${PARAMETROS_PADRAO.jurosMensalPct}% a.m.`}</option>)}
          </select>
          <span className="tabular-nums">{negocio.parcelasSaldo}× de {brl(p.valorParcela)}{p.juros > 0 ? ` (juros ${brl(p.juros)})` : ''}</span>
        </label>
      </div>
    </Painel>
  );
}
