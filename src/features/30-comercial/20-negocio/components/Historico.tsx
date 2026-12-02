/**
 * DMC:    FTT-30-20-20-400A
 * Título: Comercial › Negócio › Histórico e registro de contato
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { Botao, Painel } from '@/components/ui';
import { data } from '@/lib/formato';
import { textoDoCampo } from '@/lib/formulario';
import type { Atividade, Negocio } from '../../00-base/schemas';
import { registrar } from '../../00-base/acoes-negocio';

const ROTULO: Readonly<Record<Atividade['tipo'], string>> = { contato: 'Contato', visita: 'Visita', reuniao: 'Reunião', projeto: 'Projeto', sistema: 'Sistema' };
const TIPOS_MANUAIS = ['contato', 'visita', 'reuniao'] as const satisfies readonly Atividade['tipo'][];

function tipoDoTexto(valor: FormDataEntryValue | null): Atividade['tipo'] {
  return TIPOS_MANUAIS.find((t) => t === valor) ?? 'contato';
}

export function Historico({ negocio, autor }: { readonly negocio: Negocio; readonly autor: string }) {
  const [aberto, setAberto] = useState(false);
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const texto = textoDoCampo(f, 'texto');
    if (texto === '') return;
    registrar(negocio.id, texto, autor, tipoDoTexto(f.get('tipo')));
    setAberto(false);
  }
  return (
    <Painel titulo="Histórico" acao={<Botao variante="secundario" className="h-8" onClick={() => setAberto(!aberto)}>+ Registrar</Botao>}>
      {aberto ? (
        <form onSubmit={enviar} className="mb-4 flex flex-col gap-2 rounded-lg bg-fundo p-3">
          <select name="tipo" className="h-9 w-40 rounded-lg border border-borda bg-superficie px-2 text-sm">
            {TIPOS_MANUAIS.map((t) => <option key={t} value={t}>{ROTULO[t]}</option>)}
          </select>
          <textarea name="texto" rows={2} required placeholder="O que foi conversado e o próximo passo" className="rounded-lg border border-borda bg-superficie p-2 text-sm" />
          <Botao type="submit" className="self-start">Salvar</Botao>
        </form>
      ) : null}
      {negocio.atividades.length === 0 ? <p className="text-sm text-texto-suave">Nenhum registro ainda. Registre o primeiro contato.</p> : null}
      <ol className="flex flex-col gap-3 border-l-2 border-borda pl-4">
        {negocio.atividades.slice(0, 30).map((a) => (
          <li key={a.id} className="text-sm">
            <p className="text-xs text-texto-suave">{data(a.data)} · {ROTULO[a.tipo]} · {a.autor}</p>
            <p>{a.texto}</p>
          </li>
        ))}
      </ol>
    </Painel>
  );
}
