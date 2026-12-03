/**
 * DMC:    FTT-30-10-30-400A
 * Título: Comercial › Funil › Status da etapa trocado direto no card
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { horarioDaLoja } from '@/lib/formato';
import { mudarStatusCompromisso, mudarStatusManual } from '../../00-base/acoes-agenda';
import { compromissoDaEtapa, COMPROMISSO_DA_ETAPA, impedimentoDoStatus, PENDENTES, ROTULO_STATUS, STATUS_DA_ETAPA, statusDoNegocio, TOM_STATUS, type TomStatus } from '../../00-base/etapas';
import { STATUS_COMPROMISSO, STATUS_MANUAL, type Negocio, type StatusCompromisso, type StatusEtapa, type StatusManual } from '../../00-base/schemas';
import { DialogoAgendar } from './DialogoAgendar';
import { DialogoImpedido } from './DialogosEtapa';

const COR: Readonly<Record<TomStatus, string>> = {
  neutro: 'bg-borda/60 text-texto',
  primaria: 'bg-primaria-suave text-primaria-escura',
  petroleo: 'bg-petroleo/15 text-petroleo',
  alerta: 'bg-alerta/15 text-alerta',
  sucesso: 'bg-sucesso/15 text-sucesso',
  erro: 'bg-erro/10 text-erro',
};

const DE_COMPROMISSO: ReadonlySet<StatusEtapa> = new Set<StatusEtapa>(STATUS_COMPROMISSO);
const MANUAIS: ReadonlySet<StatusEtapa> = new Set<StatusEtapa>(STATUS_MANUAL);
const ehCompromisso = (s: StatusEtapa): s is StatusCompromisso => DE_COMPROMISSO.has(s);
const ehManual = (s: StatusEtapa): s is StatusManual => MANUAIS.has(s);

interface Props {
  readonly negocio: Negocio;
  readonly nomeCliente: string;
  readonly autor: string;
}

type Janela = { readonly qual: 'agendar' } | { readonly qual: 'impedido'; readonly texto: string; readonly novo: StatusEtapa };

/** Remarcar, ou escolher um status pendente sem data, abre a agenda em vez de só trocar o rótulo. */
function pedeAgenda(n: Negocio, novo: StatusEtapa): boolean {
  if (!COMPROMISSO_DA_ETAPA[n.etapa]) return false;
  return novo === 'remarcado' || (PENDENTES.has(novo) && (compromissoDaEtapa(n)?.inicio ?? '') === '');
}

export function SeletorStatus({ negocio, nomeCliente, autor }: Props) {
  const navegar = useNavigate();
  const [janela, setJanela] = useState<Janela | null>(null);
  const status = statusDoNegocio(negocio);
  const opcoes = STATUS_DA_ETAPA[negocio.etapa];
  const classe = `rounded-full px-2 py-0.5 text-xs font-semibold ${COR[TOM_STATUS[status]]}`;
  const tipo = COMPROMISSO_DA_ETAPA[negocio.etapa];
  if (opcoes.length === 0 || negocio.situacao === 'perdido') return <span className={classe}>{ROTULO_STATUS[status]}</span>;

  function escolher(novo: StatusEtapa) {
    const texto = impedimentoDoStatus(negocio, novo, horarioDaLoja());
    if (texto) { setJanela({ qual: 'impedido', texto, novo }); return; }
    if (pedeAgenda(negocio, novo)) { setJanela({ qual: 'agendar' }); return; }
    if (ehCompromisso(novo) && tipo) mudarStatusCompromisso(negocio.id, novo, autor);
    else if (ehManual(novo)) mudarStatusManual(negocio.id, novo, autor);
  }
  const saida = (novo: StatusEtapa) => novo === 'pronto'
    ? { rotulo: 'Importar o PROMOB', fazer: () => void navegar(`/comercial/negocios/${negocio.id}/proposta`) }
    : tipo ? { rotulo: 'Remarcar', fazer: () => setJanela({ qual: 'agendar' }) } : undefined;

  return (
    <>
      <select
        aria-label="Status"
        value={status}
        onChange={(e) => { const v = opcoes.find((o) => o === e.target.value); if (v) escolher(v); }}
        onClick={(e) => e.stopPropagation()}
        className={`${classe} field-sizing-content cursor-pointer appearance-none border-0 pr-5 bg-[length:10px] bg-[right_6px_center] bg-no-repeat`}
        style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 10 6%27%3E%3Cpath d=%27M0 0l5 6 5-6z%27 fill=%27currentColor%27 opacity=%27.6%27/%3E%3C/svg%3E")' }}
      >
        {opcoes.map((o) => <option key={o} value={o}>{ROTULO_STATUS[o]}</option>)}
      </select>
      {janela?.qual === 'agendar' && tipo ? <DialogoAgendar negocio={negocio} tipo={tipo} nomeCliente={nomeCliente} autor={autor} aoFechar={() => setJanela(null)} /> : null}
      {janela?.qual === 'impedido' ? <DialogoImpedido texto={janela.texto} saida={saida(janela.novo)} aoFechar={() => setJanela(null)} /> : null}
    </>
  );
}
