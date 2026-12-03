/**
 * DMC:    FTT-30-10-70-400A
 * Título: Comercial › Funil › Lista "Para fazer hoje"
 * BREX:   FTT-00-00-00-022A
 */
import { Link } from 'react-router-dom';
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

export function ParaHoje({ negocios, clientes, responsaveis }: Props) {
  const agora = agoraNaLoja();
  const tarefas = tarefasDoDia(negocios, agora, (n) => { const a = alertaDoNegocio(n, agora); return a ? textoDoAlerta(a) : null; });
  const nome = (id: string): string => {
    const n = negocios.find((x) => x.id === id);
    return clienteDe(clientes, n?.clienteId)?.nome ?? n?.titulo ?? '';
  };
  const responsavelDe = (id: string): string => quem(negocios.find((x) => x.id === id), responsaveis);
  return (
    <section aria-label="Para fazer hoje" className="rounded-xl border-l-4 border-primaria bg-superficie p-4 shadow-[0_1px_0_rgba(0,0,0,0.04)]">
      <h2 className="text-sm font-semibold">Para fazer hoje {tarefas.length > 0 ? `(${tarefas.length})` : ''}</h2>
      {tarefas.length === 0 ? <p className="mt-1 text-sm text-texto-suave">Tudo em dia.</p> : null}
      <ul className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
        {tarefas.slice(0, MAX_VISIVEIS).map((t) => (
          <li key={`${t.negocioId}-${t.texto}`}>
            <Link to={`/comercial/negocios/${t.negocioId}`} className={`text-sm hover:underline ${t.urgente ? 'text-erro' : ''}`}>
              {t.hora ? <strong className="tabular-nums">{t.hora} </strong> : null}{t.texto}: <span className="font-medium">{nome(t.negocioId)}</span>{responsavelDe(t.negocioId) ? <span className="text-texto-suave"> · {responsavelDe(t.negocioId)}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
      {tarefas.length > MAX_VISIVEIS ? <p className="mt-1 text-xs text-texto-suave">E mais {tarefas.length - MAX_VISIVEIS}.</p> : null}
    </section>
  );
}
