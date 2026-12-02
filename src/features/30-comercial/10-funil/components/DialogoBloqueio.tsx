/**
 * DMC:    FTT-30-10-95-400A
 * Título: Comercial › Funil › Bloquear o card (motivo, previsão e próxima ação)
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { Botao, Campo } from '@/components/ui';
import { textoDoCampo } from '@/lib/formulario';
import { bloquear } from '../../00-base/acoes-bloqueio';
import { MOTIVOS_BLOQUEIO, type MotivoBloqueio, type Negocio } from '../../00-base/schemas';
import { hoje } from '../../00-base/store';
import { Dialogo } from './Dialogo';

const ehMotivo = (v: string): v is MotivoBloqueio => MOTIVOS_BLOQUEIO.some((m) => m === v);

export function DialogoBloqueio({ negocio, autor, aoFechar }: { readonly negocio: Negocio; readonly autor: string; readonly aoFechar: () => void }) {
  const [erro, setErro] = useState('');
  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const motivo = textoDoCampo(f, 'motivo');
    const previsao = textoDoCampo(f, 'previsao');
    if (!ehMotivo(motivo) || previsao < hoje()) { setErro('Escolha o motivo e uma previsão de hoje em diante.'); return; }
    bloquear(negocio.id, { motivo, previsao, proximaAcao: textoDoCampo(f, 'acao') }, autor);
    aoFechar();
  }
  return (
    <Dialogo titulo="Bloquear card" aoFechar={aoFechar}>
      <form onSubmit={salvar} className="flex flex-col gap-3">
        <p className="text-sm text-texto-suave">O card fica marcado como bloqueado e não conta como parado até a previsão.</p>
        <label className="flex flex-col gap-1 text-sm">Motivo
          <select name="motivo" required className="h-10 rounded-lg border border-borda bg-superficie px-2 text-sm">
            {MOTIVOS_BLOQUEIO.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </label>
        <Campo rotulo="Previsão para destravar" name="previsao" type="date" required min={hoje()} />
        <Campo rotulo="Próxima ação" name="acao" placeholder="Ex.: cobrar as medidas da cozinha com o cliente" />
        {erro ? <p role="alert" className="text-sm text-erro">{erro}</p> : null}
        <div className="flex justify-end gap-2">
          <Botao type="button" variante="secundario" onClick={aoFechar}>Cancelar</Botao>
          <Botao type="submit">Bloquear</Botao>
        </div>
      </form>
    </Dialogo>
  );
}
