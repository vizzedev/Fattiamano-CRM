/**
 * DMC:    FTT-30-10-40-400A
 * Título: Comercial › Funil › Botão principal do card (próximo passo)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { horarioDaLoja } from '@/lib/formato';
import { irPara, marcarAssinado, mudarStatusCompromisso, mudarStatusManual } from '../../00-base/acoes-agenda';
import { COMPROMISSO_DA_ETAPA, impedimentoDoStatus } from '../../00-base/etapas';
import type { Acao, IdAcao } from '../../00-base/proxima-acao';
import type { Negocio, StatusEtapa, TipoCompromisso } from '../../00-base/schemas';
import { DialogoAgendar } from './DialogoAgendar';
import { DialogoClassificar, DialogoContato, DialogoDepoisApresentacao, DialogoImpedido, DialogoQualificar } from './DialogosEtapa';

interface Props {
  readonly negocio: Negocio;
  readonly acao: Acao;
  readonly nomeCliente: string;
  readonly autor: string;
  /** "suave" no card (o próximo passo sem gritar); "cheio" na tela do negócio. */
  readonly variante?: 'cheio' | 'suave';
}

const ESTILO = {
  cheio: 'clay-primario mt-2.5 w-full rounded-full px-3 py-2 text-sm font-semibold text-white hover:brightness-105 active:translate-y-px',
  suave: 'mt-3 flex w-full items-center justify-between gap-2 rounded-xl bg-primaria-suave px-3 py-2 text-left text-[13px] font-semibold text-primaria-escura transition-colors hover:bg-primaria hover:text-white active:translate-y-px',
} as const;

type Imediata = (n: Negocio, autor: string) => void;

/** Ações que acontecem num clique, sem janela. */
const IMEDIATAS: Partial<Readonly<Record<IdAcao, Imediata>>> = {
  confirmar: (n, a) => mudarStatusCompromisso(n.id, 'confirmado', a),
  realizar: (n, a) => mudarStatusCompromisso(n.id, 'realizado', a),
  projeto_pronto: (n, a) => mudarStatusManual(n.id, 'pronto', a),
  versao_pronta: (n, a) => mudarStatusManual(n.id, 'versao_pronta', a),
  marcar_assinado: (n, a) => marcarAssinado(n.id, a),
  retomar: (n, a) => irPara(n.id, 'lead', a),
};

/** Status que a ação marca, para conferir se já pode. */
const STATUS_DA_ACAO: Partial<Readonly<Record<IdAcao, StatusEtapa>>> = { realizar: 'realizado', projeto_pronto: 'pronto' };

const ROTA: Partial<Readonly<Record<IdAcao, string>>> = { abrir_mesa: 'proposta', emitir_contrato: 'contrato' };

/** Janela aberta pela ação (tipo de compromisso quando é agendamento). */
type Janela = { readonly qual: 'agendar'; readonly tipo: TipoCompromisso } | { readonly qual: 'contato' | 'qualificar' | 'classificar' | 'depois' } | { readonly qual: 'impedido'; readonly texto: string; readonly saida?: Saida | undefined };
type Saida = { readonly rotulo: string; readonly fazer: () => void };

const JANELA: Partial<Readonly<Record<IdAcao, 'contato' | 'qualificar' | 'classificar' | 'depois'>>> = {
  registrar_contato: 'contato', qualificar: 'qualificar', classificar: 'classificar', depois_apresentacao: 'depois',
};

export function BotaoAcao({ negocio, acao, nomeCliente, autor, variante = 'cheio' }: Props) {
  const navegar = useNavigate();
  const [janela, setJanela] = useState<Janela | null>(null);

  const saidaDe = (id: IdAcao): Saida => id === 'projeto_pronto'
    ? { rotulo: 'Importar o PROMOB', fazer: () => void navegar(`/comercial/negocios/${negocio.id}/proposta`) }
    : { rotulo: 'Remarcar', fazer: () => { const tipo = COMPROMISSO_DA_ETAPA[negocio.etapa]; if (tipo) setJanela({ qual: 'agendar', tipo }); } };

  function clicar() {
    const marca = STATUS_DA_ACAO[acao.id];
    const texto = marca ? impedimentoDoStatus(negocio, marca, horarioDaLoja()) : '';
    if (texto) { setJanela({ qual: 'impedido', texto, saida: saidaDe(acao.id) }); return; }
    const imediata = IMEDIATAS[acao.id];
    if (imediata) { imediata(negocio, autor); return; }
    const rota = ROTA[acao.id];
    if (rota) { void navegar(`/comercial/negocios/${negocio.id}/${rota}`); return; }
    if (acao.tipo) { setJanela({ qual: 'agendar', tipo: acao.tipo }); return; }
    const qual = JANELA[acao.id];
    if (qual) setJanela({ qual });
  }

  return (
    <>
      <button type="button" onClick={clicar} className={ESTILO[variante]}>
        {acao.rotulo}
        {variante === 'suave' ? <ArrowRight size={14} aria-hidden className="shrink-0" /> : null}
      </button>
      {janela ? <JanelaAcao janela={janela} negocio={negocio} nomeCliente={nomeCliente} autor={autor} aoFechar={() => setJanela(null)} /> : null}
    </>
  );
}

function JanelaAcao({ janela, ...p }: { readonly janela: Janela; readonly negocio: Negocio; readonly nomeCliente: string; readonly autor: string; readonly aoFechar: () => void }) {
  switch (janela.qual) {
    case 'agendar': return <DialogoAgendar {...p} tipo={janela.tipo} />;
    case 'contato': return <DialogoContato {...p} />;
    case 'qualificar': return <DialogoQualificar {...p} />;
    case 'classificar': return <DialogoClassificar {...p} />;
    case 'depois': return <DialogoDepoisApresentacao {...p} />;
    case 'impedido': return <DialogoImpedido texto={janela.texto} saida={janela.saida} aoFechar={p.aoFechar} />;
  }
}
