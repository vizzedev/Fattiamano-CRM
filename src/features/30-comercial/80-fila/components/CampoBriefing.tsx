/**
 * DMC:    FTT-30-80-00-430A
 * Título: Comercial › Fila e briefing › Controle de cada tipo de pergunta do briefing
 * BREX:   FTT-00-00-00-022A
 *
 * Texto e número gravam ao sair do campo (não a cada tecla); escolhas gravam no clique.
 */
import { useId, useState } from 'react';
import { num } from '@/lib/formato';
import type { CampoBriefing as Campo, ValorBriefing } from '../briefing';

interface Props {
  readonly campo: Campo;
  readonly valor: ValorBriefing | undefined;
  /** Resultado do campo calculado. */
  readonly calculado?: number | null | undefined;
  readonly aoMudar: (v: ValorBriefing) => void;
}

const CAMPO = 'clay-campo w-full rounded-2xl px-4 text-sm text-texto';
const CHIP = 'rounded-full px-3 py-1.5 text-sm transition';

function Texto({ campo, valor, aoMudar, id }: Props & { readonly id: string }) {
  const [rascunho, setRascunho] = useState(typeof valor === 'string' || typeof valor === 'number' ? String(valor) : '');
  const gravar = () => {
    if (campo.tipo !== 'numero') { aoMudar(rascunho.trim() === '' ? null : rascunho); return; }
    const n = Number(rascunho.replace(',', '.'));
    aoMudar(rascunho.trim() === '' || !Number.isFinite(n) ? null : n);
  };
  if (campo.tipo === 'texto_longo') {
    return <textarea id={id} rows={3} value={rascunho} onChange={(e) => setRascunho(e.currentTarget.value)} onBlur={gravar} className={`${CAMPO} py-3`} />;
  }
  return (
    <span className="flex items-center gap-2">
      <input id={id} value={rascunho} onChange={(e) => setRascunho(e.currentTarget.value)} onBlur={gravar} inputMode={campo.tipo === 'numero' ? 'decimal' : 'text'}
        placeholder={campo.tipo === 'cor' ? 'Ex.: Freijó, Branco TX' : ''} className={`${CAMPO} h-11`} />
      {campo.unidade ? <span className="shrink-0 text-sm text-texto-suave">{campo.unidade}</span> : null}
    </span>
  );
}

function SimNao({ valor, aoMudar }: Props) {
  return (
    <span role="radiogroup" className="clay-afundado flex w-fit gap-1 rounded-full p-1">
      {([['Sim', true], ['Não', false]] as const).map(([r, v]) => (
        <button key={r} type="button" role="radio" aria-checked={valor === v} onClick={() => aoMudar(valor === v ? null : v)}
          className={`${CHIP} ${valor === v ? 'clay-primario text-white' : 'text-texto-suave hover:text-texto'}`}>{r}</button>
      ))}
    </span>
  );
}

function Multipla({ campo, valor, aoMudar }: Props) {
  const marcadas: readonly string[] = typeof valor === 'object' && valor !== null ? valor : [];
  const alternar = (o: string) => { const nova = marcadas.includes(o) ? marcadas.filter((x) => x !== o) : [...marcadas, o]; aoMudar(nova.length ? nova : null); };
  return (
    <span className="flex flex-wrap gap-1.5">
      {(campo.opcoes ?? []).map((o) => (
        <button key={o} type="button" aria-pressed={marcadas.includes(o)} onClick={() => alternar(o)}
          className={`${CHIP} ${marcadas.includes(o) ? 'clay-primario text-white' : 'clay text-texto-suave hover:text-texto'}`}>{o}</button>
      ))}
    </span>
  );
}

type PropsControle = Props & { readonly id: string };

function Selecao({ campo, valor, aoMudar, id }: PropsControle) {
  return (
    <select id={id} value={typeof valor === 'string' ? valor : ''} onChange={(e) => aoMudar(e.currentTarget.value || null)} className={`${CAMPO} h-11`}>
      <option value="">Escolha…</option>
      {(campo.opcoes ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

function Calculado({ campo, calculado, id }: PropsControle) {
  const texto = calculado === null || calculado === undefined ? '—' : `${num(calculado)}${campo.unidade ? ` ${campo.unidade}` : ''}`;
  return <p id={id} className="clay-afundado rounded-2xl px-4 py-2.5 text-sm font-semibold">{texto}</p>;
}

const CONTROLES: Readonly<Record<Campo['tipo'], (p: PropsControle) => React.JSX.Element>> = {
  texto: Texto, texto_longo: Texto, numero: Texto, cor: Texto, simnao: SimNao, multipla: Multipla, selecao: Selecao, calculado: Calculado,
};

function Controle(props: PropsControle) {
  const Componente = CONTROLES[props.campo.tipo];
  return <Componente {...props} />;
}

export function CampoBriefing(props: Props) {
  const id = useId();
  const { campo } = props;
  const largo = campo.tipo === 'texto_longo' || campo.tipo === 'multipla';
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${largo ? 'sm:col-span-2' : ''}`}>
      <label htmlFor={id} className="text-sm font-medium">{campo.rotulo}{campo.tipo === 'calculado' ? <span className="ml-1 text-xs font-normal text-texto-suave">(calculado)</span> : null}</label>
      <Controle {...props} id={id} />
      {campo.ajuda ? <p className="text-xs text-texto-suave">{campo.ajuda}</p> : null}
    </div>
  );
}
