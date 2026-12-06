/**
 * DMC:    FTT-30-30-30-400A
 * Título: Comercial › Negociação › Desconto (barra, % ou valor), alçada e RT
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { Botao, CampoMoeda, Etiqueta, Painel } from '@/components/ui';
import { alcadaNecessaria, papelAprovaDesconto, ROTULO_PAPEL, type Perfil } from '@/features/10-acesso';
import { brl } from '@/lib/formato';
import { ajustarProposta, pedirAprovacao } from '../../00-base/acoes-negocio';
import type { Negocio } from '../../00-base/schemas';
import { arred, descontoParaChegarEm, pctDoDesconto, type Proposta } from '../logic';

const MAX_DESCONTO = 30;
const MAX_RT = 30;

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

function CampoRt({ negocio, perfil }: { readonly negocio: Negocio; readonly perfil: Perfil }) {
  return (
    <label className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-fundo p-3 text-sm">
      <span className="min-w-0">RT de {negocio.arquiteto} <span className="text-xs text-texto-suave">(reserva técnica)</span></span>
      <span className="flex items-center gap-1">
        <input type="number" min={0} max={MAX_RT} step={0.5} value={negocio.rtPct} aria-label="RT do arquiteto em %"
          onChange={(e) => ajustarProposta(negocio.id, perfil.nome, { rtPct: Math.min(MAX_RT, Math.max(0, Number(e.currentTarget.value))) })}
          className="h-9 w-20 clay-campo rounded-xl px-2 text-right tabular-nums" />%
      </span>
    </label>
  );
}

/** Diz o valor que quer e a mesa acha o desconto. */
function ChegarEm({ negocio, perfil, p }: { readonly negocio: Negocio; readonly perfil: Perfil; readonly p: Proposta }) {
  const [alvo, setAlvo] = useState(Number.NaN);
  const [aviso, setAviso] = useState('');
  function calcular(e: FormEvent) {
    e.preventDefault();
    const valor = arred(alvo);
    const pct = descontoParaChegarEm(p.tabela, valor);
    if (pct === null) { setAviso(valor > p.tabela ? `Acima da tabela (${brl(p.tabela)}): fica sem desconto.` : 'Escreva o valor em reais, por exemplo 250.000,00.'); return; }
    if (pct > MAX_DESCONTO) { setAviso(`Precisaria de ${pct.toLocaleString('pt-BR')}% de desconto, acima do máximo de ${MAX_DESCONTO}%.`); return; }
    const desconto = arred(p.tabela - valor);
    ajustarProposta(negocio.id, perfil.nome, { descontoPct: pctDoDesconto(p.tabela, desconto), descontoValor: desconto });
    setAviso(`Desconto de ${brl(desconto)} (${pctDoDesconto(p.tabela, desconto).toLocaleString('pt-BR')}%): fica exatamente ${brl(valor)}.`);
  }
  return (
    <form onSubmit={calcular} className="mt-3 flex flex-col gap-1.5 rounded-lg bg-fundo p-3 text-sm">
      <label htmlFor="chegar-em" className="font-medium">Chegar em</label>
      <span className="flex flex-wrap gap-2">
        <CampoMoeda id="chegar-em" placeholder="400.000,00" valor={Number.isNaN(alvo) ? null : alvo} aoMudar={(v) => { setAlvo(v); setAviso(''); }} className="h-9 flex-1 basis-40" />
        <Botao type="submit" variante="secundario" className="h-9" disabled={Number.isNaN(alvo)}>Calcular desconto</Botao>
      </span>
      {aviso ? <span role="status" className="text-xs text-texto-suave">{aviso}</span> : null}
    </form>
  );
}

const SEM_CONTORNO = { outline: 'none' } as const;
const MOLDURA = 'clay-campo flex h-9 min-w-0 items-center gap-1 rounded-xl px-3 text-sm focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-petroleo';

/** % do desconto: digita à vontade e vale ao sair do campo ou apertar Enter. */
function CampoPercentual({ valor, aoConfirmar }: { readonly valor: number; readonly aoConfirmar: (pct: number) => void }) {
  const [texto, setTexto] = useState<string | null>(null);
  const mostrado = texto ?? valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const sair = () => {
    if (texto !== null && texto.trim() !== '') aoConfirmar(Number(texto.replace(',', '.')));
    setTexto(null);
  };
  return (
    <span className={MOLDURA}>
      <input inputMode="decimal" aria-label="Desconto em %" value={mostrado} onFocus={() => setTexto(mostrado)} onBlur={sair}
        onChange={(e) => setTexto(e.currentTarget.value.replace(/[^\d,]/g, '').replace(/,(?=.*,)/g, ''))}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        className="min-w-0 flex-1 bg-transparent text-right text-texto tabular-nums" style={SEM_CONTORNO} />
      <span aria-hidden className="text-xs text-texto-suave">%</span>
    </span>
  );
}

/** Desconto pela barra, pelo % ou pelo valor em reais (o % sai arredondado para baixo, para não passar da alçada). */
function Desconto({ negocio, perfil, p }: { readonly negocio: Negocio; readonly perfil: Perfil; readonly p: Proposta }) {
  const exato = negocio.pagamento.descontoValor !== undefined;
  const definir = (pct: number) => {
    if (!Number.isFinite(pct)) return;
    const limitado = Math.min(MAX_DESCONTO, Math.max(0, Math.floor(pct * 100 + 1e-9) / 100));
    if (limitado !== negocio.descontoPct || exato) ajustarProposta(negocio.id, perfil.nome, { descontoPct: limitado });
  };
  // Pelo valor em R$, o valor fica exato; o % (arredondado para baixo) é o que decide a alçada.
  const porValor = (v: number) => {
    if (Number.isNaN(v) || !(p.tabela > 0)) return;
    const valor = arred(Math.min(p.tabela, Math.max(0, v)));
    const pct = pctDoDesconto(p.tabela, valor);
    if (pct > MAX_DESCONTO || valor === 0) { definir(pct); return; }
    if (valor !== p.desconto || !exato) ajustarProposta(negocio.id, perfil.nome, { descontoPct: pct, descontoValor: valor });
  };
  return (
    <div className="flex flex-col gap-2 text-sm">
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span>Desconto sobre a tabela</span>
        <span className="grid w-full grid-cols-[6.5rem_minmax(0,1fr)] gap-2 sm:w-auto sm:grid-cols-[6.5rem_10rem]">
          <CampoPercentual valor={negocio.descontoPct} aoConfirmar={definir} />
          <CampoMoeda aria-label="Desconto em reais" valor={p.desconto} aoConfirmar={porValor} className="h-9 text-sm" />
        </span>
      </span>
      <input type="range" aria-label="Desconto sobre a tabela" min={0} max={MAX_DESCONTO} step={0.5} value={negocio.descontoPct} onChange={(e) => definir(Number(e.currentTarget.value))} className="accent-primaria" />
      <span aria-hidden className="relative h-2">
        {[0, 5, 15, MAX_DESCONTO].map((v) => <span key={v} className="absolute top-0 h-2 w-px bg-borda" style={{ left: `${(v / MAX_DESCONTO) * 100}%` }} />)}
      </span>
      <span className="text-xs text-texto-suave">Alçadas: vendas até 5%, gerente até 15%, acima disso diretoria (máximo {MAX_DESCONTO}%). Pelo valor em R$, o desconto fica exato e o % aparece arredondado.</span>
    </div>
  );
}

export function ControlesProposta({ negocio, perfil, p }: { readonly negocio: Negocio; readonly perfil: Perfil; readonly p: Proposta }) {
  return (
    <Painel titulo="Desconto">
      <Desconto negocio={negocio} perfil={perfil} p={p} />
      {p.tabela > 0 ? <ChegarEm negocio={negocio} perfil={perfil} p={p} /> : null}
      <div className="mt-3"><SituacaoAlcada negocio={negocio} perfil={perfil} /></div>
      {negocio.arquiteto ? <CampoRt negocio={negocio} perfil={perfil} /> : null}
    </Painel>
  );
}
