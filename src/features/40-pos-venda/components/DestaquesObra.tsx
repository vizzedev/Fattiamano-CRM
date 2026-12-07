/**
 * DMC:    FTT-40-20-60-400A
 * Título: Pós-venda › Obra › Destaques e pessoas da obra, no desenho da tela do negócio comercial
 * BREX:   FTT-00-00-00-022A
 */
import type { ReactNode } from 'react';
import { Avatar } from '@/features/30-comercial';
import { Painel } from '@/components/ui';
import { brl, data } from '@/lib/formato';
import { cobertura } from '../logic';
import { RESPONSAVEL_ETAPA_POS, SLA_ETAPA_POS, type Obra } from '../schemas';
import { quemCuida } from './situacao';

const BLOCO = 'flex min-w-0 flex-col gap-1 rounded-2xl bg-superficie/70 p-3.5 shadow-[inset_0_1px_2px_rgb(255_255_255/0.6)]';
const ROTULO = 'text-[11px] font-medium tracking-wide text-texto-suave uppercase';

function Destaque({ rotulo, valor, apoio }: { readonly rotulo: string; readonly valor: ReactNode; readonly apoio: string }) {
  return (
    <div className={BLOCO}>
      <span className={ROTULO}>{rotulo}</span>
      <span className="truncate text-lg leading-tight font-semibold tracking-[-0.01em] tabular-nums">{valor}</span>
      <span className="truncate text-xs text-texto-suave">{apoio}</span>
    </div>
  );
}

function prazo(o: Obra): { readonly valor: ReactNode; readonly apoio: string } {
  const sla = SLA_ETAPA_POS[o.etapa];
  if (sla === 0) return { valor: 'Encerrada', apoio: 'Sem prazo' };
  const resta = sla - o.diasNaEtapa;
  return { valor: resta >= 0 ? `${resta} ${resta === 1 ? 'dia' : 'dias'}` : <span className="text-erro">Atrasada {-resta}d</span>, apoio: `${o.diasNaEtapa} de ${sla} dias na etapa` };
}

export function DestaquesObra({ obra }: { readonly obra: Obra }) {
  const c = cobertura(obra);
  const quem = quemCuida(obra);
  const papel = RESPONSAVEL_ETAPA_POS[obra.etapa];
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Destaque rotulo="Contrato" valor={brl(obra.valorContrato)} apoio={`Assinado ${data(obra.assinadoEm)}`} />
      <Destaque rotulo="Entrada" valor={`${c.pct}% da fábrica`} apoio={`${brl(obra.entrada)} · ${obra.entradaPagas} de ${obra.entradaVezes} paga${obra.entradaPagas === 1 ? '' : 's'}`} />
      <Destaque rotulo="Prazo da etapa" {...prazo(obra)} />
      <div className="flex min-w-0 items-center gap-3 rounded-2xl bg-superficie/70 p-3.5 shadow-[inset_0_1px_2px_rgb(255_255_255/0.6)]">
        <Avatar nome={quem} descricao={`${quem} · ${papel}`} tamanho="m" />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className={ROTULO}>Quem cuida</span>
          <span className="truncate font-semibold">{quem}</span>
          <span className="truncate text-xs text-texto-suave">{papel}</span>
        </span>
      </div>
    </div>
  );
}

function Pessoa({ nome, papel, suave = false }: { readonly nome: string; readonly papel: string; readonly suave?: boolean }) {
  return (
    <li className="flex min-w-0 items-center gap-2.5">
      <Avatar nome={nome} descricao={`${nome} · ${papel}`} tom={suave ? 'suave' : 'chumbo'} />
      <span className="flex min-w-0 flex-col"><span className="truncate text-sm font-medium">{nome}</span><span className="truncate text-xs text-texto-suave">{papel}</span></span>
    </li>
  );
}

/** Pessoas da obra e o saldo do cliente, à direita, como o resumo do negócio comercial. */
export function ResumoObra({ obra }: { readonly obra: Obra }) {
  return (
    <div className="flex flex-col gap-4">
      <Painel titulo="Pessoas">
        <ul className="grid grid-cols-1 gap-x-4 gap-y-3.5 sm:grid-cols-2">
          <Pessoa nome={obra.cliente} papel={`Cliente · ${obra.cidade}`} suave />
          <Pessoa nome={obra.vendedora} papel="Vendedor(a)" />
          <Pessoa nome={obra.projetista} papel="Projetista" />
          {obra.arquiteto ? <Pessoa nome={obra.arquiteto} papel="Arquiteto" suave /> : null}
        </ul>
      </Painel>
      <Painel titulo="Pagamento do cliente">
        <dl className="text-sm">
          <div className="flex justify-between gap-3 py-1"><dt className="text-texto-suave">Custo de fábrica</dt><dd className="tabular-nums">{brl(obra.custoFabrica)}</dd></div>
          <div className="flex justify-between gap-3 py-1"><dt className="text-texto-suave">Saldo do cliente</dt><dd className="tabular-nums">{brl(obra.valorContrato - obra.entrada)}</dd></div>
          <div className="flex justify-between gap-3 py-1"><dt className="text-texto-suave">Parcelas do saldo</dt><dd className="tabular-nums">{obra.saldoPagas} de {obra.saldoVezes} pagas</dd></div>
        </dl>
      </Painel>
    </div>
  );
}
