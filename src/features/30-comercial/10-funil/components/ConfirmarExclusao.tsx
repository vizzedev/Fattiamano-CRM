/**
 * DMC:    FTT-30-10-14-400A
 * Título: Comercial › Funil › Confirmação de exclusão (negócio, cliente, arquiteto ou indicador)
 * BREX:   FTT-00-00-00-022A
 *
 * Toda exclusão passa por esta janela: diz o que some junto e que não dá para desfazer.
 * O foco começa em Cancelar, para Enter não excluir por engano. Com impedimento, mostra o
 * motivo e só o botão de fechar.
 */
import { useEffect, type ReactNode } from 'react';
import { Trash2 } from 'lucide-react';
import { Botao } from '@/components/ui';
import { Dialogo } from './Dialogo';

interface Props {
  readonly titulo: string;
  /** O que some junto. */
  readonly children: ReactNode;
  /** Motivo de não poder excluir; vazio quando pode. */
  readonly impedimento?: string;
  readonly confirmar: () => void;
  readonly cancelar: () => void;
}

export function ConfirmarExclusao({ titulo, children, impedimento = '', confirmar, cancelar }: Props) {
  useEffect(() => { document.querySelector<HTMLButtonElement>('[data-cancelar-exclusao]')?.focus(); }, []);
  return (
    <Dialogo titulo={titulo} aoFechar={cancelar} respiro>
      {impedimento ? (
        <p className="rounded-xl bg-alerta/10 p-3 text-sm text-alerta">{impedimento}</p>
      ) : (
        <div className="flex flex-col gap-2 text-sm text-texto-suave">
          {children}
          <p className="font-medium text-erro">Não dá para desfazer.</p>
        </div>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Botao data-cancelar-exclusao variante="secundario" onClick={cancelar}>{impedimento ? 'Fechar' : 'Cancelar'}</Botao>
        {impedimento ? null : (
          <button type="button" onClick={confirmar} className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-erro px-5 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:brightness-110 active:translate-y-px">
            <Trash2 size={15} aria-hidden /> Excluir
          </button>
        )}
      </div>
    </Dialogo>
  );
}
