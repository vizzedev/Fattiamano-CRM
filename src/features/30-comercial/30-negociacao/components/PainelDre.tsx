/**
 * DMC:    FTT-30-30-70-400A
 * Título: Comercial › Negociação › DRE do negócio (oculto por padrão)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Painel } from '@/components/ui';
import { brl, num } from '@/lib/formato';
import type { Dre } from '../dre';

function Indicador({ rotulo, valor, nota, tom = '' }: { readonly rotulo: string; readonly valor: string; readonly nota: string; readonly tom?: string }) {
  return (
    <div className="rounded-lg bg-fundo p-2.5">
      <p className="text-xs leading-tight text-texto-suave">{rotulo}</p>
      <p className={`text-base font-semibold tabular-nums ${tom}`}>{valor}</p>
      <p className="text-[11px] text-texto-suave">{nota}</p>
    </div>
  );
}

function Conteudo({ d }: { readonly d: Dre }) {
  const tomMargem = d.margemPct < 10 ? 'text-erro' : d.margemPct < 20 ? 'text-alerta' : 'text-sucesso';
  const tomCobertura = d.coberturaFabricaPct < 90 ? 'text-erro' : 'text-sucesso';
  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-2">
        <Indicador rotulo="Cobertura da fábrica" valor={`${num(d.coberturaFabricaPct)}%`} nota="meta 90% a 100%" tom={tomCobertura} />
        <Indicador rotulo="Markup efetivo" valor={`${d.markupEfetivo.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}×`} nota={`juros ${brl(d.proposta.juros)}`} />
        <Indicador rotulo="Margem líquida" valor={`${num(d.margemPct)}%`} nota={brl(d.lucro)} tom={tomMargem} />
      </div>
      <table className="mt-3 w-full text-sm">
        <tbody>
          <tr className="font-semibold"><td className="py-1">Receita (valor negociado)</td><td className="text-right tabular-nums whitespace-nowrap">{brl(d.proposta.negociado)}</td></tr>
          {d.linhas.map((l) => (
            <tr key={l.rotulo} className="border-t border-borda">
              <td className="py-1 pr-2">(−) {l.rotulo}<span className="block text-xs text-texto-suave">{l.base === 'custo' ? 'custo do PROMOB' : l.base}</span></td>
              <td className="text-right tabular-nums whitespace-nowrap">{brl(l.valor)}</td>
            </tr>
          ))}
          <tr className="border-t-2 border-borda font-semibold"><td className="py-1 pr-2">Resultado<span className="block text-xs font-normal text-texto-suave">{num(d.margemPct)}% da venda</span></td><td className={`text-right tabular-nums whitespace-nowrap ${tomMargem}`}>{brl(d.lucro)}</td></tr>
        </tbody>
      </table>
    </>
  );
}

export function PainelDre({ dre }: { readonly dre: Dre }) {
  const [visivel, setVisivel] = useState(false);
  const botao = (
    <button type="button" onClick={() => setVisivel(!visivel)} className="flex items-center gap-1 text-xs font-medium text-primaria" aria-expanded={visivel}>
      {visivel ? <EyeOff size={14} aria-hidden /> : <Eye size={14} aria-hidden />} {visivel ? 'Ocultar' : 'Mostrar'}
    </button>
  );
  return (
    <Painel titulo={visivel ? 'DRE do negócio' : 'DRE do negócio (oculto)'} acao={botao}>
      {visivel ? <Conteudo d={dre} /> : <p className="text-sm text-texto-suave">Custos, comissões e margem ficam escondidos durante o atendimento.</p>}
    </Painel>
  );
}
