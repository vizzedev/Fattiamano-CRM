/**
 * DMC:    FTT-30-20-50-400A
 * Título: Comercial › Negócio › Destaques (valor, próximo passo, prazo da etapa e quem cuida)
 * BREX:   FTT-00-00-00-022A
 *
 * O que a pessoa precisa saber de relance, em blocos com número grande e rótulo pequeno.
 */
import type { ReactNode } from 'react';
import { agoraNaLoja, brl, data, dataRelativa } from '@/lib/formato';
import { Avatar } from '../../00-base/components/Avatar';
import { compromissoDaEtapa, PENDENTES, ROTULO_COMPROMISSO, ROTULO_PAPEL_ETAPA, responsavelDaEtapa } from '../../00-base/etapas';
import { SLA_ETAPA } from '../../00-base/funis';
import type { Negocio } from '../../00-base/schemas';
import { useComercial } from '../../00-base/store';
import { propostaDoNegocio } from '../../30-negociacao/doNegocio';
import { diasAte } from '../../10-funil/logic';

interface Bloco {
  readonly rotulo: string;
  readonly valor: ReactNode;
  readonly apoio: string;
}

function Destaque({ rotulo, valor, apoio }: Bloco) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-2xl bg-superficie/70 p-3.5 shadow-[inset_0_1px_2px_rgb(255_255_255/0.6)]">
      <span className="text-[11px] font-medium tracking-wide text-texto-suave uppercase">{rotulo}</span>
      <span className="truncate text-lg leading-tight font-semibold tracking-[-0.01em] tabular-nums">{valor}</span>
      <span className="truncate text-xs text-texto-suave">{apoio}</span>
    </div>
  );
}

const capitalizar = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function useValor(n: Negocio): Bloco {
  const p = propostaDoNegocio(n, useComercial().config.parametros);
  if (!p) return { rotulo: 'Valor', valor: <span className="text-texto-suave">Sem proposta</span>, apoio: 'Importe o PROMOB na mesa' };
  if (n.contrato) return { rotulo: 'Contrato', valor: brl(p.totalCliente), apoio: `Nº ${n.contrato.numero}` };
  return { rotulo: 'Negociado', valor: brl(p.negociado), apoio: n.descontoPct > 0 ? `${n.descontoPct.toLocaleString('pt-BR')}% de desconto` : 'Sem desconto' };
}

/** Compromisso marcado na etapa ou, sem ele, o próximo contato combinado. */
function proximoPasso(n: Negocio): Bloco {
  const c = compromissoDaEtapa(n);
  if (c && c.inicio !== '' && PENDENTES.has(c.status)) {
    return { rotulo: ROTULO_COMPROMISSO[c.tipo], valor: `${capitalizar(dataRelativa(c.inicio))}, ${c.inicio.slice(11, 16)}`, apoio: c.local || 'Local a definir' };
  }
  if (n.proximoContato) return { rotulo: 'Próximo contato', valor: capitalizar(dataRelativa(n.proximoContato)), apoio: data(n.proximoContato) };
  return { rotulo: 'Próximo passo', valor: <span className="text-texto-suave">Nada marcado</span>, apoio: 'Registre um contato' };
}

/** Entrega do projeto ou retomada da nutrição; nas outras etapas, o prazo combinado da etapa. */
function prazo(n: Negocio): Bloco {
  const hoje = agoraNaLoja().slice(0, 10);
  const contagem = (iso: string) => { const d = diasAte(iso, hoje); return d === 0 ? 'Hoje' : d > 0 ? `${d} ${d === 1 ? 'dia' : 'dias'}` : `Atrasado ${-d}d`; };
  if (n.etapa === 'projeto' && n.prazoProjeto) return { rotulo: 'Entrega do projeto', valor: n.status === 'pronto' ? 'Pronto' : contagem(n.prazoProjeto), apoio: data(n.prazoProjeto) };
  if (n.etapa === 'nutricao' && n.retomarEm) return { rotulo: 'Retomar', valor: contagem(n.retomarEm), apoio: data(n.retomarEm) };
  return { rotulo: 'Prazo da etapa', valor: SLA_ETAPA[n.etapa], apoio: `Entrou ${dataRelativa(n.etapaDesde)}` };
}

function QuemCuida({ negocio }: { readonly negocio: Negocio }) {
  const resp = responsavelDaEtapa(negocio, useComercial().config.responsaveis);
  const nome = compromissoDaEtapa(negocio)?.responsavel || resp.nome;
  const papel = ROTULO_PAPEL_ETAPA[resp.papel];
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl bg-superficie/70 p-3.5 shadow-[inset_0_1px_2px_rgb(255_255_255/0.6)]">
      <Avatar nome={nome} descricao={nome ? `${nome} · ${papel}` : `${papel} a definir`} tamanho="m" />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[11px] font-medium tracking-wide text-texto-suave uppercase">Quem cuida</span>
        <span className={`truncate font-semibold ${nome ? '' : 'text-alerta'}`}>{nome || 'A definir'}</span>
        <span className="truncate text-xs text-texto-suave">{papel}</span>
      </span>
    </div>
  );
}

/** `colunas`: 4 na tela do negócio, 2 no painel lateral. */
export function Destaques({ negocio, colunas = 4 }: { readonly negocio: Negocio; readonly colunas?: 2 | 4 }) {
  const valor = useValor(negocio);
  return (
    <div className={`grid grid-cols-2 gap-3 ${colunas === 4 ? 'lg:grid-cols-4' : ''}`}>
      <Destaque {...valor} />
      <Destaque {...proximoPasso(negocio)} />
      <Destaque {...prazo(negocio)} />
      <QuemCuida negocio={negocio} />
    </div>
  );
}
