/**
 * DMC:    FTT-30-30-70-400A
 * Título: Comercial › Negociação › DRE do negócio (oculto por padrão)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Painel } from '@/components/ui';
import { brl, num } from '@/lib/formato';
import { FAIXAS_SAUDE, saudeDoResultado, type Dre, type Saude } from '../dre';

function Indicador({ rotulo, valor, nota, tom = '' }: { readonly rotulo: string; readonly valor: string; readonly nota: string; readonly tom?: string }) {
  return (
    <div className="rounded-lg bg-fundo p-2.5">
      <p className="text-xs leading-tight text-texto-suave">{rotulo}</p>
      <p className={`text-base font-semibold tabular-nums ${tom}`}>{valor}</p>
      <p className="text-[11px] text-texto-suave">{nota}</p>
    </div>
  );
}

const SAUDE: Readonly<Record<Saude, { readonly rotulo: string; readonly texto: string; readonly caixa: string }>> = {
  saudavel: { rotulo: 'Venda saudável', texto: 'text-sucesso', caixa: 'border-sucesso/40 bg-sucesso/10' },
  atencao: { rotulo: 'Atenção na margem', texto: 'text-alerta', caixa: 'border-alerta/40 bg-alerta/10' },
  critica: { rotulo: 'Margem crítica', texto: 'text-erro', caixa: 'border-erro/40 bg-erro/10' },
};

/** Resultado em destaque, na cor da saúde da venda (verde, laranja ou vermelho). */
function CartaoResultado({ d }: { readonly d: Dre }) {
  const s = SAUDE[saudeDoResultado(d.margemPct)];
  return (
    <div role="status" className={`mt-3 rounded-xl border-2 p-3 ${s.caixa}`}>
      <div className={`flex items-start justify-between gap-3 ${s.texto}`}>
        <p className="min-w-0 text-sm font-semibold"><span className="block text-[11px] font-medium tracking-wide uppercase opacity-80">Resultado</span>
          <span className="flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full bg-current" />{s.rotulo}</span></p>
        <p className="shrink-0 text-right tabular-nums"><span className="block text-lg leading-tight font-bold whitespace-nowrap">{brl(d.lucro)}</span><span className="text-xs font-medium">{num(d.margemPct)}% da venda</span></p>
      </div>
      <p className="mt-1.5 text-[11px] text-texto-suave">Verde a partir de {FAIXAS_SAUDE.saudavel}% de margem líquida, laranja de {FAIXAS_SAUDE.atencao}% a {FAIXAS_SAUDE.saudavel}%, vermelho abaixo de {FAIXAS_SAUDE.atencao}%.</p>
    </div>
  );
}

function Conteudo({ d }: { readonly d: Dre }) {
  const tomMargem = SAUDE[saudeDoResultado(d.margemPct)].texto;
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
        </tbody>
      </table>
      <CartaoResultado d={d} />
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
