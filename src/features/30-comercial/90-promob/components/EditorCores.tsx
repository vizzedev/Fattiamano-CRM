/**
 * DMC:    FTT-30-90-00-420A
 * Título: Comercial › Promob › Catálogo de cores (código do Promob, nome, material, fabricante, amostra)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Botao, Painel } from '@/components/ui';
import { pode, type Perfil } from '@/features/10-acesso';
import { auditar, definir, useComercial } from '../../00-base/store';
import { AvisoSoLeitura, SoLeitura } from '../../00-base/components/SoLeitura';
import { CORES_DE_PARTIDA, MATERIAIS, problemasDoCatalogo, type CorDePlanejados } from '../cores';

const ENTRADA = 'clay-campo h-9 min-w-0 rounded-xl px-3 text-sm';

export function salvarCores(cores: readonly CorDePlanejados[], autor: string): void {
  definir((e) => ({ ...e, config: { ...e.config, cores: cores.map((c) => ({ ...c, codigo: c.codigo.trim().toUpperCase(), nome: c.nome.trim(), fabricante: c.fabricante.trim() })) } }));
  auditar(autor, 'Catálogo de cores', `${cores.length} cores`);
}

function LinhaCor({ c, mudar }: { readonly c: CorDePlanejados; readonly mudar: (c: CorDePlanejados) => void }) {
  const material = (v: string) => MATERIAIS.find((m) => m === v) ?? c.material;
  return (
    <li className={`grid grid-cols-[2.25rem_5rem_minmax(0,1fr)] items-center gap-2 py-2 sm:grid-cols-[2.25rem_5rem_minmax(0,1fr)_9rem_minmax(0,10rem)_auto] ${c.ativa ? '' : 'opacity-60'}`}>
      <input type="color" aria-label={`Amostra de ${c.nome || c.codigo}`} value={c.hex} onChange={(e) => mudar({ ...c, hex: e.currentTarget.value })} className="h-9 w-9 cursor-pointer rounded-lg border border-borda bg-transparent" />
      <input aria-label="Código no Promob" value={c.codigo} maxLength={5} onChange={(e) => mudar({ ...c, codigo: e.currentTarget.value.toUpperCase() })} className={`${ENTRADA} font-mono uppercase`} />
      <input aria-label="Nome da cor" value={c.nome} maxLength={60} onChange={(e) => mudar({ ...c, nome: e.currentTarget.value })} className={ENTRADA} />
      <select aria-label="Material" value={c.material} onChange={(e) => mudar({ ...c, material: material(e.currentTarget.value) })} className={`${ENTRADA} col-span-2 sm:col-span-1`}>
        {MATERIAIS.map((m) => <option key={m} value={m}>{m}</option>)}
      </select>
      <input aria-label="Fabricante da chapa" placeholder="Fabricante" value={c.fabricante} maxLength={40} onChange={(e) => mudar({ ...c, fabricante: e.currentTarget.value })} className={ENTRADA} />
      <label className="flex items-center gap-1.5 text-xs text-texto-suave"><input type="checkbox" checked={c.ativa} onChange={(e) => mudar({ ...c, ativa: e.currentTarget.checked })} className="accent-primaria" /> Ligada</label>
    </li>
  );
}

export function EditorCores({ perfil }: { readonly perfil: Perfil }) {
  const { config } = useComercial();
  const salvo = config.cores ?? CORES_DE_PARTIDA;
  const [lista, setLista] = useState<readonly CorDePlanejados[]>(salvo);
  const [problemas, setProblemas] = useState<string[]>([]);
  const [aviso, setAviso] = useState('');
  const edita = pode(perfil, 'cores', true);
  const mudou = JSON.stringify(lista) !== JSON.stringify(salvo);
  function salvar() {
    const p = problemasDoCatalogo(lista.map((c) => ({ ...c, codigo: c.codigo.trim().toUpperCase(), nome: c.nome.trim() })));
    setProblemas(p);
    if (p.length > 0) return;
    salvarCores(lista, perfil.nome);
    setAviso('Catálogo salvo. As próximas importações já reconhecem essas cores.');
  }
  const mudar = (i: number) => (c: CorDePlanejados) => { setLista((l) => l.map((x, j) => (j === i ? c : x))); setAviso(''); };
  const nova = () => setLista((l) => [...l, { codigo: '', nome: '', material: 'MDP', fabricante: '', hex: '#cccccc', ativa: true }]);
  return (
    <section className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-4">
      <h1 className="sr-only">Catálogo de cores</h1>
      <AvisoSoLeitura mostrar={!edita} texto="Só quem cuida do catálogo muda as cores. Aqui você consulta as cores que o sistema reconhece." />
      <p className="text-sm text-texto-suave">O código é o que o Promob põe no fim da referência da peça ("PA901 <strong>CIN</strong>"). A importação usa este catálogo para sugerir a cor de cada ambiente; código que não está aqui aparece como "sem cadastro". A amostra é a cor média da chapa.</p>
      {edita ? (
        <header className="flex flex-wrap items-center justify-end gap-2">
          {aviso && !mudou ? <span className="mr-auto text-sm text-sucesso">{aviso}</span> : null}
          <Botao variante="secundario" disabled={!mudou} onClick={() => { setLista(salvo); setProblemas([]); }}>Desfazer</Botao>
          <Botao disabled={!mudou} onClick={salvar}>Salvar catálogo</Botao>
        </header>
      ) : null}
      {problemas.length > 0 ? (
        <div role="alert" className="rounded-2xl bg-erro/10 p-3 text-sm text-erro"><p className="font-medium">Corrija antes de salvar:</p><ul className="mt-1 list-disc pl-5">{problemas.map((p) => <li key={p}>{p}</li>)}</ul></div>
      ) : null}
      <SoLeitura editar={edita}>
        <Painel titulo={`Cores (${lista.filter((c) => c.ativa).length} ligadas)`} acao={<Botao variante="secundario" className="h-8" onClick={nova}><Plus size={14} aria-hidden /> Cor</Botao>}>
          <ul className="divide-y divide-borda">{lista.map((c, i) => <LinhaCor key={i} c={c} mudar={mudar(i)} />)}</ul>
        </Painel>
      </SoLeitura>
    </section>
  );
}
