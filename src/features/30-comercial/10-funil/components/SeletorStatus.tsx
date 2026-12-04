/**
 * DMC:    FTT-30-10-30-400A
 * Título: Comercial › Funil › Status da etapa trocado direto no card
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type ReactNode } from 'react';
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

interface Aberta {
  readonly negocio: Negocio;
  readonly nomeCliente: string;
  readonly janela: Janela;
}

/** Remarcar, ou escolher um status pendente sem data, abre a agenda em vez de só trocar o rótulo. */
function pedeAgenda(n: Negocio, novo: StatusEtapa): boolean {
  if (!COMPROMISSO_DA_ETAPA[n.etapa]) return false;
  return novo === 'remarcado' || (PENDENTES.has(novo) && (compromissoDaEtapa(n)?.inicio ?? '') === '');
}

export interface TrocaDeStatus {
  readonly escolher: (n: Negocio, nomeCliente: string, novo: StatusEtapa) => void;
  /** Diálogos que a troca pode abrir (agendar, ou explicar por que ainda não pode). */
  readonly janelas: ReactNode;
}

/**
 * Trocar o status do negócio com as mesmas regras do seletor do card: usado pelo seletor e pelo
 * arraste entre colunas de status do workspace.
 */
export function useTrocaDeStatus(autor: string): TrocaDeStatus {
  const navegar = useNavigate();
  const [aberta, setAberta] = useState<Aberta | null>(null);
  function escolher(negocio: Negocio, nomeCliente: string, novo: StatusEtapa) {
    const tipo = COMPROMISSO_DA_ETAPA[negocio.etapa];
    const texto = impedimentoDoStatus(negocio, novo, horarioDaLoja());
    if (texto) { setAberta({ negocio, nomeCliente, janela: { qual: 'impedido', texto, novo } }); return; }
    if (pedeAgenda(negocio, novo)) { setAberta({ negocio, nomeCliente, janela: { qual: 'agendar' } }); return; }
    if (ehCompromisso(novo) && tipo) mudarStatusCompromisso(negocio.id, novo, autor);
    else if (ehManual(novo)) mudarStatusManual(negocio.id, novo, autor);
  }
  const fechar = () => setAberta(null);
  const tipo = aberta ? COMPROMISSO_DA_ETAPA[aberta.negocio.etapa] : undefined;
  const saida = (a: Aberta, novo: StatusEtapa) => novo === 'pronto'
    ? { rotulo: 'Importar o PROMOB', fazer: () => void navegar(`/comercial/negocios/${a.negocio.id}/proposta`) }
    : tipo ? { rotulo: 'Remarcar', fazer: () => setAberta({ ...a, janela: { qual: 'agendar' } }) } : undefined;
  const janelas = aberta === null ? null : (
    <>
      {aberta.janela.qual === 'agendar' && tipo ? <DialogoAgendar negocio={aberta.negocio} tipo={tipo} nomeCliente={aberta.nomeCliente} autor={autor} aoFechar={fechar} /> : null}
      {aberta.janela.qual === 'impedido' ? <DialogoImpedido texto={aberta.janela.texto} saida={saida(aberta, aberta.janela.novo)} aoFechar={fechar} /> : null}
    </>
  );
  return { escolher, janelas };
}

/** Status só para ler (no card): a troca fica no workspace da etapa e na tela do negócio. */
export function ChipStatus({ negocio }: { readonly negocio: Negocio }) {
  const status = statusDoNegocio(negocio);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${COR[TOM_STATUS[status]]}`}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {ROTULO_STATUS[status]}
    </span>
  );
}

export function SeletorStatus({ negocio, nomeCliente, autor }: Props) {
  const { escolher, janelas } = useTrocaDeStatus(autor);
  const status = statusDoNegocio(negocio);
  const opcoes = STATUS_DA_ETAPA[negocio.etapa];
  const classe = `rounded-full px-2 py-0.5 text-xs font-semibold ${COR[TOM_STATUS[status]]}`;
  if (opcoes.length === 0 || negocio.situacao === 'perdido') return <span className={classe}>{ROTULO_STATUS[status]}</span>;

  return (
    <>
      <select
        aria-label="Status"
        value={status}
        onChange={(e) => { const v = opcoes.find((o) => o === e.target.value); if (v) escolher(negocio, nomeCliente, v); }}
        onClick={(e) => e.stopPropagation()}
        className={`${classe} field-sizing-content cursor-pointer appearance-none border-0 pr-5 bg-[length:10px] bg-[right_6px_center] bg-no-repeat`}
        style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 10 6%27%3E%3Cpath d=%27M0 0l5 6 5-6z%27 fill=%27currentColor%27 opacity=%27.6%27/%3E%3C/svg%3E")' }}
      >
        {opcoes.map((o) => <option key={o} value={o}>{ROTULO_STATUS[o]}</option>)}
      </select>
      {janelas}
    </>
  );
}
