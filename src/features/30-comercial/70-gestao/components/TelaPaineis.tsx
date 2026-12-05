/**
 * DMC:    FTT-30-70-90-400A
 * Título: Comercial › Gestão › Painéis de gestão (carteira, contratos, bloqueios, valor por etapa e por pessoa)
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type ReactNode } from 'react';
import { Painel } from '@/components/ui';
import { brl, agoraNaLoja } from '@/lib/formato';
import { useContagem } from '@/lib/useContagem';
import { ROTULO_ETAPA, type Negocio } from '../../00-base/schemas';
import { useComercial } from '../../00-base/store';
import { propostaDoNegocio } from '../../30-negociacao/doNegocio';
import { resumoDaCarteira, valorPorEtapa, valorPorPessoa, type LinhaEtapa, type LinhaPessoa } from '../paineis';

const TH = 'py-1.5 pr-3 text-left font-medium whitespace-nowrap text-texto-suave';
const TD = 'py-1.5 pr-3 tabular-nums';

function Numero({ rotulo, valor, nota = '' }: { readonly rotulo: string; readonly valor: ReactNode; readonly nota?: string }) {
  return (
    <div className="clay rounded-3xl p-3">
      <p className="text-[11px] font-semibold tracking-wide text-texto-suave uppercase">{rotulo}</p>
      <p className="text-xl font-semibold tabular-nums">{valor}</p>
      {nota ? <p className="text-xs text-texto-suave">{nota}</p> : null}
    </div>
  );
}

function Barras({ linhas }: { readonly linhas: readonly LinhaEtapa[] }) {
  const maior = Math.max(1, ...linhas.map((l) => l.valor));
  return (
    <ul className="flex flex-col gap-2">
      {linhas.map((l) => (
        <li key={l.etapa} className="grid grid-cols-[minmax(0,9.5rem)_minmax(2.5rem,1fr)_auto] items-center gap-2 text-sm">
          <span className="whitespace-nowrap">{ROTULO_ETAPA[l.etapa]} <span className="text-texto-suave">({l.qtd})</span></span>
          <span className="h-3 rounded-full bg-borda/40"><span className="block h-3 rounded-full bg-primaria" style={{ width: `${(l.valor / maior) * 100}%` }} /></span>
          <span className="text-right tabular-nums">{brl(l.valor)}</span>
        </li>
      ))}
    </ul>
  );
}

function TabelaPessoas({ linhas }: { readonly linhas: readonly LinhaPessoa[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-borda"><th className={TH}>Vendedor(a)</th><th className={TH}>Abertos</th><th className={TH}>Carteira</th><th className={TH}>Contratos no mês</th><th className={TH}>Vendido no mês</th></tr></thead>
        <tbody>{linhas.map((l) => <tr key={l.nome} className="border-b border-borda/60"><td className="py-1.5 pr-3">{l.nome}</td><td className={TD}>{l.abertos}</td><td className={TD}>{brl(l.carteira)}</td><td className={TD}>{l.contratos}</td><td className={TD}>{brl(l.vendido)}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

/** Valor em reais que sobe até o total ao abrir a tela (o leitor de tela lê só o total). */
function ReaisContando({ valor }: { readonly valor: number }) {
  const contando = useContagem(valor);
  return <><span className="sr-only">{brl(valor)}</span><span aria-hidden>{brl(contando)}</span></>;
}

export function TelaPaineis() {
  const { negocios, config } = useComercial();
  const [mes, setMes] = useState(agoraNaLoja().slice(0, 7));
  const valorDe = (n: Negocio): number => propostaDoNegocio(n, config.parametros)?.negociado ?? 0;
  const r = resumoDaCarteira(negocios, valorDe, mes);
  return (
    <section className="flex flex-col gap-4">
      <Painel>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h1 className="text-sm font-semibold tracking-wide uppercase">Painéis de gestão</h1><p className="text-sm text-texto-suave">Carteira aberta hoje e contratos emitidos no mês escolhido.</p></div>
          <label className="text-sm">Mês <input type="month" value={mes} onChange={(e) => setMes(e.target.value)} className="ml-1 clay-campo rounded-xl px-2 py-1" /></label>
        </div>
        <div className="cascata mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Numero rotulo="Em carteira" valor={<ReaisContando valor={r.carteira} />} nota={`${r.abertos} negócios abertos`} />
          <Numero rotulo="Contratos no mês" valor={String(r.contratosMes)} nota={brl(r.valorContratosMes)} />
          <Numero rotulo="Ticket médio" valor={brl(r.ticketMedio)} nota="contratos do mês" />
          <Numero rotulo="Conversão" valor={`${r.conversaoPct.toLocaleString('pt-BR')}%`} nota="ganhos sobre ganhos e perdidos" />
          <Numero rotulo="Bloqueados" valor={String(r.bloqueados)} nota="cards travados de propósito" />
        </div>
      </Painel>
      <div className="cascata grid gap-4 lg:grid-cols-2">
        <Painel titulo="Valor em aberto por etapa"><Barras linhas={valorPorEtapa(negocios, valorDe)} /></Painel>
        <Painel titulo="Por vendedor(a)"><TabelaPessoas linhas={valorPorPessoa(negocios, valorDe, mes)} /></Painel>
      </div>
    </section>
  );
}
