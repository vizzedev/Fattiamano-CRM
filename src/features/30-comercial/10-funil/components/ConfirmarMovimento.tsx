/**
 * DMC:    FTT-30-10-17-400A
 * Título: Comercial › Funil › Confirmação ao soltar um card em outra coluna ("Mover X de A para B?")
 * BREX:   FTT-00-00-00-022A
 *
 * Evita mover um card por engano. Enquanto a janela está aberta, o card já aparece na coluna em que
 * foi solto. Duas linhas dizem de onde sai e para onde vai ("De" ao lado da coluna de origem, "Para"
 * ao lado da de destino). Enter confirma (o foco vai para o botão Mover); Esc ou Cancelar fazem o
 * card voltar para onde estava.
 */
import { useEffect } from 'react';
import { Botao } from '@/components/ui';
import { Dialogo } from './Dialogo';

interface Props {
  readonly card: string;
  readonly de: string;
  readonly para: string;
  readonly confirmar: () => void;
  readonly cancelar: () => void;
}

const ROTULO = 'text-[11px] font-medium tracking-wide text-texto-suave uppercase';
const COLUNA = 'min-w-0 justify-self-start truncate rounded-xl px-3 py-1.5 text-[13px]';

export function ConfirmarMovimento({ card, de, para, confirmar, cancelar }: Props) {
  // Depois que a janela abre (o showModal põe o foco no X), o foco vai para "Mover": Enter confirma.
  useEffect(() => { document.querySelector<HTMLButtonElement>('[data-confirmar-movimento]')?.focus(); }, []);
  return (
    <Dialogo titulo={`Mover ${card}?`} aoFechar={cancelar} respiro>
      <dl className="grid grid-cols-[2.75rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2" aria-label={`De ${de} para ${para}`}>
        <dt className={ROTULO}>De</dt>
        <dd className={`${COLUNA} bg-borda/45 text-texto`}>{de}</dd>
        <dt className={ROTULO}>Para</dt>
        <dd className={`${COLUNA} bg-primaria-suave font-medium text-primaria-escura`}>{para}</dd>
      </dl>
      <div className="flex justify-end gap-2">
        <Botao variante="secundario" onClick={cancelar}>Cancelar</Botao>
        <Botao data-confirmar-movimento onClick={confirmar}>Mover</Botao>
      </div>
    </Dialogo>
  );
}
