/**
 * DMC:    FTT-30-30-20-410A
 * Título: Comercial › Negociação › Revisar o nome e os quatro textos do ambiente (vão para o cliente)
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { Botao } from '@/components/ui';
import { editarAmbiente, type TextosDoAmbiente } from '../../00-base/acoes-negocio';
import type { Ambiente } from '../../00-base/schemas';

const CAMPO = 'clay-campo w-full rounded-xl px-3 py-2 text-sm font-normal';
const LIMITE = 1000;

const CAMPOS: readonly { readonly chave: keyof Omit<TextosDoAmbiente, 'nome'>; readonly rotulo: string; readonly dica: string }[] = [
  { chave: 'cor', rotulo: 'Cor', dica: 'Ex.: MDP Cinamomo e Nude Vel.' },
  { chave: 'puxador', rotulo: 'Puxador', dica: 'Ex.: Puxador Sottile dourado.' },
  { chave: 'ferragem', rotulo: 'Ferragem', dica: 'Ex.: Dobradiças com amortecedor - HAFELE.' },
  { chave: 'observacao', rotulo: 'Observação', dica: 'INCLUSO: …; …. NÃO INCLUSO: …' },
];

interface Props {
  readonly negocioId: string;
  readonly a: Ambiente;
  readonly autor: string;
  readonly fechar: () => void;
}

export function EditarAmbiente({ negocioId, a, autor, fechar }: Props) {
  const [textos, setTextos] = useState<TextosDoAmbiente>({ nome: a.nome, cor: a.cor, puxador: a.puxador, ferragem: a.ferragem, observacao: a.observacao });
  const [erro, setErro] = useState('');
  function salvar(e: FormEvent) {
    e.preventDefault();
    const nome = textos.nome.trim();
    if (nome.length < 1 || nome.length > 160) { setErro('O nome do ambiente vai de 1 a 160 letras.'); return; }
    editarAmbiente(negocioId, a.id, { ...textos, nome }, autor);
    fechar();
  }
  const mudar = (chave: keyof TextosDoAmbiente, v: string) => { setTextos((t) => ({ ...t, [chave]: v.slice(0, LIMITE) })); setErro(''); };
  return (
    <form onSubmit={salvar} className="mt-2 flex flex-col gap-2 rounded-2xl bg-fundo p-3">
      <label className="flex flex-col gap-1 text-xs font-medium text-texto-suave">Nome do ambiente
        <input value={textos.nome} maxLength={160} onChange={(e) => mudar('nome', e.currentTarget.value)} className={`${CAMPO} text-texto`} />
      </label>
      {CAMPOS.map((c) => (
        <label key={c.chave} className="flex flex-col gap-1 text-xs font-medium text-texto-suave">{c.rotulo}
          <textarea rows={c.chave === 'observacao' ? 3 : 2} value={textos[c.chave]} placeholder={c.dica} onChange={(e) => mudar(c.chave, e.currentTarget.value)} className={`${CAMPO} text-texto`} />
        </label>
      ))}
      {erro ? <p role="alert" className="text-xs text-erro">{erro}</p> : null}
      <div className="flex flex-wrap justify-end gap-2">
        <Botao type="button" variante="fantasma" className="h-9" onClick={fechar}>Cancelar</Botao>
        <Botao type="submit" className="h-9">Salvar textos</Botao>
      </div>
    </form>
  );
}
