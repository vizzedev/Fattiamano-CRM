/**
 * DMC:    FTT-40-20-30-400A
 * Título: Pós-venda › Obra › Montagem por ambiente (equipe, descarga com fotos, conclusão e pagamento no dia 5)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Camera, Check, MessageCircle } from 'lucide-react';
import { brl, data, horarioDaLoja } from '@/lib/formato';
import { Painel } from '@/components/ui';
import { dia5DoMesSeguinte, MONTAGEM_PCT, valorMontagem } from '../logic';
import { ROTULO_AMBIENTE, type AmbienteObra, type Obra, type SituacaoAmbiente } from '../schemas';
import { avancarAmbiente } from '../store';

const ACAO: Readonly<Record<SituacaoAmbiente, string | null>> = {
  aguardando: 'Registrar descarga (fotos)', descarregado: 'Iniciar montagem', montando: 'Concluir ambiente', concluido: null,
};

const TOM: Readonly<Record<SituacaoAmbiente, string>> = {
  aguardando: 'bg-borda/60 text-texto', descarregado: 'bg-petroleo/15 text-petroleo', montando: 'bg-alerta/15 text-alerta', concluido: 'bg-sucesso/15 text-sucesso',
};

function mensagem(obra: Obra, a: AmbienteObra): string {
  const quando = a.agendadoPara ? data(a.agendadoPara) : 'a combinar';
  return `Olá, ${obra.cliente.split(' ')[0] ?? ''}! A montagem do ambiente ${a.nome} está agendada para ${quando}, com a ${a.equipe ?? 'nossa equipe'}. Qualquer dúvida, é só responder aqui. Fattiamano`;
}

function Ambiente({ obra, a }: { readonly obra: Obra; readonly a: AmbienteObra }) {
  const [copiado, setCopiado] = useState(false);
  const acao = ACAO[a.situacao];
  const valor = valorMontagem(a);
  const copiar = () => { void navigator.clipboard.writeText(mensagem(obra, a)).then(() => setCopiado(true)); };
  return (
    <li className="flex flex-col gap-2 rounded-2xl border border-borda p-3 @lg:flex-row @lg:items-center @lg:justify-between">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2"><strong className="text-sm">{a.nome}</strong><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${TOM[a.situacao]}`}>{ROTULO_AMBIENTE[a.situacao]}</span></p>
        <p className="mt-0.5 text-xs text-texto-suave">
          {a.equipe ?? 'Sem equipe'} · {a.agendadoPara ? `agendado ${data(a.agendadoPara)}` : 'sem data'} · <Camera size={11} aria-hidden className="inline" /> {a.fotos} foto{a.fotos === 1 ? '' : 's'}
        </p>
        <p className="mt-0.5 text-xs text-texto-suave">
          Montagem {MONTAGEM_PCT}% da NF ({brl(a.valorNf)}) = <strong className="text-texto">{brl(valor)}</strong>
          {a.concluidoEm ? <> · concluído {data(a.concluidoEm)}, paga em <strong className="text-texto">{data(dia5DoMesSeguinte(a.concluidoEm))}</strong></> : null}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-1.5">
        <button type="button" onClick={copiar} className="inline-flex items-center gap-1 rounded-md border border-borda px-2 py-1 text-xs font-medium hover:border-primaria hover:text-primaria">
          {copiado ? <Check size={13} aria-hidden /> : <MessageCircle size={13} aria-hidden />} {copiado ? 'Mensagem copiada' : 'Mensagem ao cliente'}
        </button>
        {acao ? <button type="button" onClick={() => avancarAmbiente(obra.id, a.nome, horarioDaLoja().slice(0, 10))} className="clay-primario inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold">{acao}</button> : null}
      </div>
    </li>
  );
}

export function MontagemAmbientes({ obra }: { readonly obra: Obra }) {
  return (
    <Painel titulo="Montagem por ambiente">
      <ul className="@container flex flex-col gap-2">
        {obra.ambientes.map((a) => <Ambiente key={a.nome} obra={obra} a={a} />)}
      </ul>
      <p className="mt-2 text-xs text-texto-suave">A data de conclusão de cada ambiente marca o pagamento da equipe no dia 5 do mês seguinte.</p>
    </Painel>
  );
}
