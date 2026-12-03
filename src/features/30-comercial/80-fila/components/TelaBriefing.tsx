/**
 * DMC:    FTT-30-80-00-420A
 * Título: Comercial › Fila e briefing › Briefing do cliente (gerais, ambientes, progresso; salva sozinho)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Copy, Plus, Trash2 } from 'lucide-react';
import { Botao, Painel } from '@/components/ui';
import { pode, type Perfil } from '@/features/10-acesso';
import { dataHora } from '@/lib/formato';
import { AvisoSoLeitura, SoLeitura } from '../../00-base/components/SoLeitura';
import { clienteDe, novoId, useComercial } from '../../00-base/store';
import { salvarBriefing } from '../acoes';
import {
  AMBIENTES_COMUNS, BRIEFING_VAZIO, calcularAmbiente, calcularGerais, MODELO_DE_PARTIDA, progressoDoBriefing,
  type AmbienteBriefing, type Briefing, type CampoBriefing as Campo, type ValorBriefing,
} from '../briefing';
import { CampoBriefing } from './CampoBriefing';

type Gravar = (b: Omit<Briefing, 'atualizadoPor' | 'atualizadoEm'>) => void;

function Campos({ campos, valores, calculados, aoMudar }: { readonly campos: readonly Campo[]; readonly valores: Readonly<Record<string, ValorBriefing>>; readonly calculados: Readonly<Record<string, number | null>>; readonly aoMudar: (k: string, v: ValorBriefing) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {campos.filter((c) => c.ativo).map((c) => <CampoBriefing key={c.id} campo={c} valor={valores[c.id]} calculado={calculados[c.id]} aoMudar={(v) => aoMudar(c.id, v)} />)}
    </div>
  );
}

interface PropsAmbiente {
  readonly a: AmbienteBriefing;
  readonly campos: readonly Campo[];
  readonly calculados: Readonly<Record<string, number | null>>;
  readonly mudar: (a: AmbienteBriefing | null) => void;
  readonly duplicar: () => void;
}

function BlocoAmbiente({ a, campos, calculados, mudar, duplicar }: PropsAmbiente) {
  const [nome, setNome] = useState(a.nome);
  const [tirar, setTirar] = useState(false);
  const acoes = (
    <span className="flex flex-wrap items-center gap-1">
      <button type="button" onClick={duplicar} aria-label={`Duplicar ${a.nome}`} className="rounded-full p-2 text-texto-suave hover:bg-superficie/70 hover:text-texto"><Copy size={14} aria-hidden /></button>
      {tirar ? (
        <span className="flex items-center gap-1 text-xs">Tirar? <button type="button" className="rounded-full bg-erro/10 px-2 py-1 font-medium text-erro" onClick={() => mudar(null)}>Sim</button><button type="button" className="px-2 py-1 text-texto-suave" onClick={() => setTirar(false)}>Não</button></span>
      ) : <button type="button" onClick={() => setTirar(true)} aria-label={`Tirar ${a.nome}`} className="rounded-full p-2 text-texto-suave hover:bg-erro/10 hover:text-erro"><Trash2 size={14} aria-hidden /></button>}
    </span>
  );
  return (
    <Painel>
      <header className="mb-4 flex items-center gap-2">
        <label className="sr-only" htmlFor={`amb-${a.id}`}>Nome do ambiente</label>
        <input id={`amb-${a.id}`} value={nome} onChange={(e) => setNome(e.currentTarget.value)} onBlur={() => { if (nome !== a.nome) mudar({ ...a, nome }); }}
          className="min-w-0 flex-1 rounded-xl bg-transparent px-1 py-1 text-lg font-semibold outline-none focus:bg-superficie/70" />
        {acoes}
      </header>
      <Campos campos={campos} valores={a.valores} calculados={calculados} aoMudar={(k, v) => mudar({ ...a, valores: { ...a.valores, [k]: v } })} />
    </Painel>
  );
}

function NovoAmbiente({ sugestoes, aoAdicionar }: { readonly sugestoes: readonly string[]; readonly aoAdicionar: (nome: string) => void }) {
  const [nome, setNome] = useState('');
  return (
    <Painel titulo="Adicionar ambiente">
      <div className="flex flex-wrap gap-1.5">
        {sugestoes.map((s) => <button key={s} type="button" onClick={() => aoAdicionar(s)} className="clay rounded-full px-3 py-1.5 text-sm text-texto-suave hover:text-primaria"><Plus size={12} aria-hidden className="mr-1 inline" />{s}</button>)}
      </div>
      <form className="mt-3 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (nome.trim()) { aoAdicionar(nome.trim()); setNome(''); } }}>
        <label className="sr-only" htmlFor="novo-ambiente">Outro ambiente</label>
        <input id="novo-ambiente" value={nome} onChange={(e) => setNome(e.currentTarget.value)} placeholder="Outro ambiente" className="clay-campo h-10 min-w-0 flex-1 basis-48 rounded-full px-4 text-sm" />
        <Botao type="submit" variante="secundario" disabled={!nome.trim()}>Adicionar</Botao>
      </form>
    </Painel>
  );
}

const semNumero = (nome: string): string => nome.replace(/^\d+\.\s*/, '');

export function TelaBriefing({ perfil }: { readonly perfil: Perfil }) {
  const { id } = useParams();
  const { negocios, clientes, config } = useComercial();
  const negocio = negocios.find((n) => n.id === id);
  if (!negocio) return <p className="text-texto-suave">Negócio não encontrado.</p>;
  const modelo = config.modeloBriefing ?? MODELO_DE_PARTIDA;
  const b = negocio.briefing ?? BRIEFING_VAZIO;
  const edita = pode(perfil, 'briefing', true);
  const gravar: Gravar = (novo) => salvarBriefing(negocio.id, novo, perfil.nome);
  const p = progressoDoBriefing(modelo, b);
  const usados = new Set(b.ambientes.map((a) => a.nome));
  const sugestoes = [...new Set([...negocio.ambientes.map((a) => semNumero(a.nome)), ...AMBIENTES_COMUNS])].filter((s) => !usados.has(s));
  const mudarAmbiente = (i: number) => (a: AmbienteBriefing | null) => gravar({ ...b, ambientes: a ? b.ambientes.map((x, j) => (j === i ? a : x)) : b.ambientes.filter((_, j) => j !== i) });
  return (
    <section className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-4">
      <Link to={`/comercial/negocios/${negocio.id}`} className="flex items-center gap-1 text-sm text-texto-suave hover:text-texto"><ArrowLeft size={14} aria-hidden /> {clienteDe(clientes, negocio.clienteId)?.nome ?? negocio.titulo}</Link>
      <header className="flex flex-wrap items-center gap-3">
        <div className="h-2 min-w-32 flex-1 overflow-hidden rounded-full bg-borda" role="progressbar" aria-valuemin={0} aria-valuemax={p.total} aria-valuenow={p.feitas} aria-label="Progresso do briefing">
          <div className="h-full rounded-full bg-primaria transition-all" style={{ width: `${p.total ? (100 * p.feitas) / p.total : 0}%` }} />
        </div>
        <span className="text-sm text-texto-suave">{p.feitas} de {p.total} respostas{b.atualizadoEm ? ` · salvo ${dataHora(b.atualizadoEm)} por ${b.atualizadoPor}` : ''}</span>
      </header>
      <AvisoSoLeitura mostrar={!edita} texto="Seu perfil só vê o briefing." />
      <SoLeitura editar={edita}>
        <Painel titulo="Gerais">
          <Campos campos={modelo.gerais} valores={b.gerais} calculados={calcularGerais(modelo, b)} aoMudar={(k, v) => gravar({ ...b, gerais: { ...b.gerais, [k]: v } })} />
        </Painel>
        {b.ambientes.map((a, i) => (
          <BlocoAmbiente key={a.id} a={a} campos={modelo.porAmbiente} calculados={calcularAmbiente(modelo, a.valores)} mudar={mudarAmbiente(i)}
            duplicar={() => gravar({ ...b, ambientes: [...b.ambientes.slice(0, i + 1), { ...a, id: novoId(), nome: `${a.nome} (cópia)` }, ...b.ambientes.slice(i + 1)] })} />
        ))}
        <NovoAmbiente sugestoes={sugestoes} aoAdicionar={(nome) => gravar({ ...b, ambientes: [...b.ambientes, { id: novoId(), nome, valores: {} }] })} />
      </SoLeitura>
    </section>
  );
}
