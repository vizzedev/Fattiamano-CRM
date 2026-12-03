/**
 * DMC:    FTT-30-20-20-400A
 * Título: Comercial › Negócio › Histórico e registro de contato
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { Botao, Painel } from '@/components/ui';
import { dataHora } from '@/lib/formato';
import { textoDoCampo } from '@/lib/formulario';
import type { Atividade, Negocio } from '../../00-base/schemas';
import { registrarContato } from '../../00-base/acoes-negocio';
import { emDias } from '../../00-base/acoes-agenda';
import { hoje } from '../../00-base/store';

const ROTULO: Readonly<Record<Atividade['tipo'], string>> = { contato: 'Contato', visita: 'Visita', reuniao: 'Reunião', projeto: 'Projeto', sistema: 'Sistema' };
const TIPOS_MANUAIS = ['contato', 'visita', 'reuniao'] as const satisfies readonly Atividade['tipo'][];

function tipoDoTexto(valor: FormDataEntryValue | null): Atividade['tipo'] {
  return TIPOS_MANUAIS.find((t) => t === valor) ?? 'contato';
}

const CAMPO = 'h-10 clay-campo rounded-xl px-2 text-sm';

function FormRegistro({ negocio, autor, aoTerminar }: { readonly negocio: Negocio; readonly autor: string; readonly aoTerminar: () => void }) {
  const [erro, setErro] = useState('');
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const texto = textoDoCampo(f, 'texto');
    const dia = textoDoCampo(f, 'dia') || hoje();
    const proximoContato = textoDoCampo(f, 'proximo');
    if (texto.length < 3) { setErro('Escreva o que foi conversado.'); return; }
    if (dia > hoje()) { setErro('O dia do contato não pode ser no futuro. Para marcar o próximo, use "Próximo contato".'); return; }
    if (proximoContato !== '' && proximoContato < hoje()) { setErro('O próximo contato precisa ser hoje ou depois.'); return; }
    registrarContato(negocio.id, { texto, tipo: tipoDoTexto(f.get('tipo')), dia, proximoContato }, autor);
    aoTerminar();
  }
  return (
    <form onSubmit={enviar} noValidate className="mb-4 flex flex-col gap-2 rounded-2xl bg-fundo p-3">
      <div className="grid gap-2 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-xs text-texto-suave">Tipo
          <select name="tipo" className={CAMPO}>{TIPOS_MANUAIS.map((t) => <option key={t} value={t}>{ROTULO[t]}</option>)}</select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-texto-suave">Dia do contato
          <input type="date" name="dia" max={hoje()} defaultValue={hoje()} className={CAMPO} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-texto-suave">Próximo contato
          <input type="date" name="proximo" min={hoje()} defaultValue={emDias(3)} className={CAMPO} />
        </label>
      </div>
      <textarea name="texto" rows={3} placeholder="O que foi conversado e o próximo passo" onChange={() => setErro('')} className="clay-campo rounded-xl p-2 text-sm" />
      {erro ? <p role="alert" className="text-xs text-erro">{erro}</p> : null}
      <div className="flex gap-2">
        <Botao type="submit">Salvar</Botao>
        <Botao type="button" variante="secundario" onClick={aoTerminar}>Cancelar</Botao>
      </div>
    </form>
  );
}

export function Historico({ negocio, autor }: { readonly negocio: Negocio; readonly autor: string }) {
  const [aberto, setAberto] = useState(false);
  return (
    <Painel titulo="Histórico" acao={aberto ? null : <Botao variante="secundario" className="h-8" onClick={() => setAberto(true)}>+ Registrar</Botao>}>
      {aberto ? <FormRegistro negocio={negocio} autor={autor} aoTerminar={() => setAberto(false)} /> : null}
      {negocio.atividades.length === 0 ? <p className="text-sm text-texto-suave">Nenhum registro ainda. Registre o primeiro contato.</p> : null}
      <ol className="flex flex-col gap-3 border-l-2 border-borda pl-4">
        {negocio.atividades.slice(0, 30).map((a) => (
          <li key={a.id} className="text-sm">
            <p className="text-xs text-texto-suave">{dataHora(a.data)} · {ROTULO[a.tipo]} · {a.autor}</p>
            <p>{a.texto}</p>
          </li>
        ))}
      </ol>
    </Painel>
  );
}
