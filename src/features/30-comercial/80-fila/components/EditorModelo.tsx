/**
 * DMC:    FTT-30-80-00-440A
 * Título: Comercial › Fila e briefing › Editor do modelo do briefing (perguntas gerais e por ambiente)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Botao, Painel } from '@/components/ui';
import { pode, type Perfil } from '@/features/10-acesso';
import { AvisoSoLeitura, SoLeitura } from '../../00-base/components/SoLeitura';
import { useComercial } from '../../00-base/store';
import { salvarModeloBriefing } from '../acoes';
import { chaveDoRotulo, MODELO_DE_PARTIDA, problemasDoModelo, ROTULO_TIPO, TIPOS_CAMPO, type CampoBriefing, type ModeloBriefing, type Parte } from '../briefing';

const ENTRADA = 'clay-campo h-9 min-w-0 rounded-xl px-3 text-sm';
const ICONE = 'rounded-full p-1.5 text-texto-suave hover:bg-superficie/70 hover:text-texto disabled:opacity-30';

interface PropsCampo {
  readonly campo: CampoBriefing;
  readonly primeiro: boolean;
  readonly ultimo: boolean;
  readonly mudar: (c: CampoBriefing | null) => void;
  readonly mover: (passo: -1 | 1) => void;
}

function Detalhes({ campo, mudar }: Pick<PropsCampo, 'campo' | 'mudar'>) {
  const escolhas = campo.tipo === 'selecao' || campo.tipo === 'multipla';
  const comUnidade = campo.tipo === 'numero' || campo.tipo === 'calculado';
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {escolhas ? (
        <label className="flex flex-col gap-1 text-xs text-texto-suave sm:col-span-2">Opções (uma por linha)
          <textarea rows={3} defaultValue={(campo.opcoes ?? []).join('\n')} onBlur={(e) => mudar({ ...campo, opcoes: e.currentTarget.value.split('\n') })} className="clay-campo rounded-xl px-3 py-2 text-sm text-texto" />
        </label>
      ) : null}
      {campo.tipo === 'calculado' ? (
        <label className="flex flex-col gap-1 text-xs text-texto-suave">Fórmula
          <input defaultValue={campo.formula ?? ''} placeholder="portas + gavetas ou soma(portas)" onBlur={(e) => mudar({ ...campo, formula: e.currentTarget.value })} className={`${ENTRADA} font-mono text-texto`} />
        </label>
      ) : null}
      {comUnidade ? (
        <label className="flex flex-col gap-1 text-xs text-texto-suave">Unidade
          <input defaultValue={campo.unidade ?? ''} placeholder="un, m, R$" maxLength={10} onBlur={(e) => mudar({ ...campo, unidade: e.currentTarget.value })} className={`${ENTRADA} text-texto`} />
        </label>
      ) : null}
      <label className="flex flex-col gap-1 text-xs text-texto-suave sm:col-span-2">Ajuda (aparece embaixo da pergunta)
        <input defaultValue={campo.ajuda ?? ''} maxLength={300} onBlur={(e) => mudar({ ...campo, ajuda: e.currentTarget.value })} className={`${ENTRADA} text-texto`} />
      </label>
    </div>
  );
}

function LinhaCampo({ campo, primeiro, ultimo, mudar, mover }: PropsCampo) {
  const tipo = (v: string) => TIPOS_CAMPO.find((t) => t === v) ?? campo.tipo;
  return (
    <li className={`flex flex-col gap-2 py-3 ${campo.ativo ? '' : 'opacity-60'}`}>
      <div className="flex flex-wrap items-center gap-2">
        <input aria-label="Pergunta" defaultValue={campo.rotulo} onBlur={(e) => mudar({ ...campo, rotulo: e.currentTarget.value })} className={`${ENTRADA} flex-1 basis-48 font-medium`} />
        <select aria-label="Tipo" value={campo.tipo} onChange={(e) => mudar({ ...campo, tipo: tipo(e.currentTarget.value) })} className={ENTRADA}>
          {TIPOS_CAMPO.map((t) => <option key={t} value={t}>{ROTULO_TIPO[t]}</option>)}
        </select>
        <span className="flex items-center gap-0.5">
          <label className="mr-1 flex items-center gap-1 text-xs text-texto-suave"><input type="checkbox" checked={campo.ativo} onChange={(e) => mudar({ ...campo, ativo: e.currentTarget.checked })} className="accent-primaria" /> Ligado</label>
          <button type="button" aria-label="Subir" disabled={primeiro} onClick={() => mover(-1)} className={ICONE}><ArrowUp size={14} aria-hidden /></button>
          <button type="button" aria-label="Descer" disabled={ultimo} onClick={() => mover(1)} className={ICONE}><ArrowDown size={14} aria-hidden /></button>
          <button type="button" aria-label={`Apagar ${campo.rotulo}`} onClick={() => mudar(null)} className={`${ICONE} hover:text-erro`}><Trash2 size={14} aria-hidden /></button>
        </span>
      </div>
      <p className="font-mono text-[11px] text-texto-suave">chave: {campo.id}</p>
      <Detalhes campo={campo} mudar={mudar} />
    </li>
  );
}

interface PropsParte {
  readonly titulo: string;
  readonly parte: Parte;
  readonly modelo: ModeloBriefing;
  /** Chaves já salvas: essas não mudam mais; as de perguntas novas acompanham o nome. */
  readonly salvas: readonly string[];
  readonly mudar: (m: ModeloBriefing) => void;
}

function ListaParte({ titulo, parte, modelo, salvas, mudar }: PropsParte) {
  const campos = modelo[parte];
  const ajustar = (antigo: CampoBriefing, novo: CampoBriefing): CampoBriefing => (salvas.includes(antigo.id) || novo.rotulo === antigo.rotulo
    ? novo : { ...novo, id: chaveDoRotulo(novo.rotulo, campos.filter((x) => x.id !== antigo.id).map((x) => x.id)) });
  const trocar = (lista: readonly CampoBriefing[]) => mudar({ ...modelo, [parte]: lista });
  const novo = () => { const id = chaveDoRotulo('Nova pergunta', campos.map((c) => c.id)); trocar([...campos, { id, rotulo: 'Nova pergunta', tipo: 'texto', ativo: true }]); };
  const mover = (i: number, passo: -1 | 1) => {
    const lista = [...campos];
    const [item] = lista.splice(i, 1);
    if (item) lista.splice(i + passo, 0, item);
    trocar(lista);
  };
  return (
    <Painel titulo={titulo} acao={<Botao variante="secundario" className="h-8" onClick={novo}><Plus size={14} aria-hidden /> Pergunta</Botao>}>
      <ul className="divide-y divide-borda">
        {campos.map((c, i) => (
          <LinhaCampo key={c.id} campo={c} primeiro={i === 0} ultimo={i === campos.length - 1} mover={(p) => mover(i, p)}
            mudar={(novoCampo) => trocar(novoCampo ? campos.map((x, j) => (j === i ? ajustar(x, novoCampo) : x)) : campos.filter((_, j) => j !== i))} />
        ))}
      </ul>
    </Painel>
  );
}

export function EditorModelo({ perfil }: { readonly perfil: Perfil }) {
  const { config } = useComercial();
  const salvo = config.modeloBriefing ?? MODELO_DE_PARTIDA;
  const [rascunho, setRascunho] = useState<ModeloBriefing>(salvo);
  const [versao, setVersao] = useState(0);
  const [problemas, setProblemas] = useState<string[]>([]);
  const [aviso, setAviso] = useState('');
  const edita = pode(perfil, 'modelo_briefing', true);
  const mudou = JSON.stringify(rascunho) !== JSON.stringify(salvo);
  const recomecar = (m: ModeloBriefing) => { setRascunho(m); setVersao((v) => v + 1); setProblemas([]); };
  function salvar() {
    const lista = problemasDoModelo(rascunho);
    setProblemas(lista);
    if (lista.length > 0) return;
    salvarModeloBriefing(rascunho, perfil.nome);
    setAviso('Modelo salvo. Os briefings já usam as perguntas novas; as respostas antigas continuam guardadas.');
  }
  return (
    <section className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-4">
      <h1 className="sr-only">Modelo do briefing</h1>
      <AvisoSoLeitura mostrar={!edita} texto="Só quem cuida do modelo muda as perguntas. Aqui você consulta o modelo em uso." />
      {edita ? (
        <header className="flex flex-wrap items-center justify-end gap-2">
          {aviso && !mudou ? <span className="mr-auto text-sm text-sucesso">{aviso}</span> : null}
          <Botao variante="fantasma" onClick={() => recomecar(MODELO_DE_PARTIDA)}>Voltar ao modelo de partida</Botao>
          <Botao variante="secundario" disabled={!mudou} onClick={() => recomecar(salvo)}>Desfazer</Botao>
          <Botao disabled={!mudou} onClick={salvar}>Salvar modelo</Botao>
        </header>
      ) : null}
      {problemas.length > 0 ? (
        <div role="alert" className="rounded-2xl bg-erro/10 p-3 text-sm text-erro"><p className="font-medium">Corrija antes de salvar:</p><ul className="mt-1 list-disc pl-5">{problemas.map((p) => <li key={p}>{p}</li>)}</ul></div>
      ) : null}
      <SoLeitura editar={edita}>
        <div key={versao} className="grid min-w-0 gap-4 xl:grid-cols-2">
          <ListaParte titulo="Perguntas gerais" parte="gerais" modelo={rascunho} salvas={salvo.gerais.map((c) => c.id)} mudar={(m) => { setRascunho(m); setAviso(''); }} />
          <ListaParte titulo="Perguntas de cada ambiente" parte="porAmbiente" modelo={rascunho} salvas={salvo.porAmbiente.map((c) => c.id)} mudar={(m) => { setRascunho(m); setAviso(''); }} />
        </div>
      </SoLeitura>
    </section>
  );
}
