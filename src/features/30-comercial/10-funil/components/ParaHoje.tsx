/**
 * DMC:    FTT-30-10-70-400A
 * Título: Comercial › Funil › Lista "Para fazer hoje" (recolhida numa linha discreta; abre no clique)
 * BREX:   FTT-00-00-00-022A
 */
import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { compromissoDaEtapa, responsavelDaEtapa } from '../../00-base/etapas';
import { alertaDoNegocio, textoDoAlerta } from '../../00-base/logic';
import { tarefasDoDia } from '../../00-base/proxima-acao';
import { clienteDe } from '../../00-base/store';
import type { Cliente, Negocio, ResponsaveisEtapa } from '../../00-base/schemas';
import { agoraNaLoja } from '@/lib/formato';

const MAX_VISIVEIS = 8;

interface Props {
  readonly negocios: readonly Negocio[];
  readonly clientes: readonly Cliente[];
  readonly responsaveis: ResponsaveisEtapa;
}

/** Pessoa que faz a tarefa: a do compromisso, ou a responsável pela etapa. */
function quem(n: Negocio | undefined, r: ResponsaveisEtapa): string {
  if (!n) return '';
  return compromissoDaEtapa(n)?.responsavel || responsavelDaEtapa(n, r).nome;
}

function textoDaLinha(total: number, urgentes: number): string {
  if (total === 0) return 'Nada pendente para hoje';
  const base = `Abra para ver o que precisa ser feito hoje · ${total} ${total === 1 ? 'tarefa' : 'tarefas'}`;
  return urgentes > 0 ? `${base}, ${urgentes} ${urgentes === 1 ? 'urgente' : 'urgentes'}` : base;
}

export function ParaHoje({ negocios, clientes, responsaveis }: Props) {
  const [aberto, setAberto] = useState(false);
  const idLista = useId();
  const agora = agoraNaLoja();
  const tarefas = tarefasDoDia(negocios, agora, (n) => { const a = alertaDoNegocio(n, agora); return a ? textoDoAlerta(a) : null; });
  const nome = (id: string): string => {
    const n = negocios.find((x) => x.id === id);
    return clienteDe(clientes, n?.clienteId)?.nome ?? n?.titulo ?? '';
  };
  const responsavelDe = (id: string): string => quem(negocios.find((x) => x.id === id), responsaveis);
  const urgentes = tarefas.filter((t) => t.urgente).length;
  const vazio = tarefas.length === 0;
  return (
    <section aria-label="Para fazer hoje" className="border-b border-borda/70">
      <button type="button" disabled={vazio} aria-expanded={aberto} aria-controls={idLista} onClick={() => setAberto(!aberto)}
        className="group flex w-full items-center gap-2 py-1.5 text-left text-xs text-texto-suave transition-colors hover:text-texto disabled:cursor-default disabled:hover:text-texto-suave">
        <span aria-hidden className={`h-1.5 w-1.5 shrink-0 rounded-full ${urgentes > 0 ? 'bg-erro' : vazio ? 'bg-borda' : 'bg-primaria'}`} />
        <span className="min-w-0 flex-1 truncate">{aberto ? 'Para fazer hoje' : textoDaLinha(tarefas.length, urgentes)}</span>
        {vazio ? null : <ChevronDown size={14} aria-hidden className={`shrink-0 transition-transform duration-300 ${aberto ? 'rotate-180' : ''}`} />}
      </button>
      <div id={idLista} className="recolhivel" data-aberto={aberto ? '' : undefined}>
        <div>
          <ul className="grid gap-x-6 gap-y-1 pt-1 pb-3 sm:grid-cols-2" inert={!aberto}>
            {tarefas.slice(0, MAX_VISIVEIS).map((t) => (
              <li key={`${t.negocioId}-${t.texto}`}>
                <Link to={`/comercial/negocios/${t.negocioId}`} className={`text-sm hover:underline ${t.urgente ? 'text-erro' : ''}`}>
                  {t.hora ? <strong className="tabular-nums">{t.hora} </strong> : null}{t.texto}: <span className="font-medium">{nome(t.negocioId)}</span>{responsavelDe(t.negocioId) ? <span className="text-texto-suave"> · {responsavelDe(t.negocioId)}</span> : null}
                </Link>
              </li>
            ))}
            {tarefas.length > MAX_VISIVEIS ? <li className="text-xs text-texto-suave">E mais {tarefas.length - MAX_VISIVEIS}.</li> : null}
          </ul>
        </div>
      </div>
    </section>
  );
}
