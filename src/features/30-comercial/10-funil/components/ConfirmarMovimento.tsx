/**
 * DMC:    FTT-30-10-17-400A
 * Título: Comercial › Funil › Confirmação ao soltar um card em outra coluna ("Mover X de A para B?")
 * BREX:   FTT-00-00-00-022A
 *
 * Evita mover um card por engano: o nome das duas colunas aparece em destaque, de onde sai e para
 * onde vai. Enter confirma (o foco vai para o botão Mover); Esc ou Cancelar deixam o card onde estava.
 */
import { useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import { Botao } from '@/components/ui';
import { Dialogo } from './Dialogo';

interface Props {
  readonly card: string;
  readonly de: string;
  readonly para: string;
  readonly confirmar: () => void;
  readonly cancelar: () => void;
}

export function ConfirmarMovimento({ card, de, para, confirmar, cancelar }: Props) {
  // Depois que a janela abre (o showModal põe o foco no X), o foco vai para "Mover": Enter confirma.
  useEffect(() => { document.querySelector<HTMLButtonElement>('[data-confirmar-movimento]')?.focus(); }, []);
  return (
    <Dialogo titulo={`Mover ${card}?`} aoFechar={cancelar}>
      <div className="flex flex-wrap items-center gap-2 text-sm" aria-label={`De ${de} para ${para}`}>
        <span className="flex flex-col rounded-2xl bg-borda/45 px-3.5 py-2">
          <span className="text-[11px] tracking-wide text-texto-suave uppercase">De</span>
          <strong className="text-base">{de}</strong>
        </span>
        <ArrowRight size={18} aria-hidden className="text-texto-suave" />
        <span className="flex flex-col rounded-2xl bg-primaria-suave px-3.5 py-2 text-primaria-escura">
          <span className="text-[11px] tracking-wide uppercase opacity-75">Para</span>
          <strong className="text-base">{para}</strong>
        </span>
      </div>
      <div className="flex justify-end gap-2">
        <Botao variante="secundario" onClick={cancelar}>Cancelar</Botao>
        <Botao data-confirmar-movimento onClick={confirmar}>Mover</Botao>
      </div>
    </Dialogo>
  );
}
