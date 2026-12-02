/**
 * DMC:    FTT-00-10-20-400A
 * Título: Núcleo › Design system › Campo de formulário
 * BREX:   FTT-00-00-00-022A
 */
import { useId, type InputHTMLAttributes } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  readonly rotulo: string;
  readonly erro?: string | undefined;
}

export function Campo({ rotulo, erro, className = '', ...resto }: Props) {
  const id = useId();
  const idErro = `${id}-erro`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-texto">
        {rotulo}
      </label>
      <input
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? idErro : undefined}
        className={`h-11 rounded-lg border bg-superficie px-3 text-sm text-texto placeholder:text-texto-suave/70 focus:border-petroleo focus:outline-none ${erro ? 'border-erro' : 'border-borda'} ${className}`}
        {...resto}
      />
      {erro ? (
        <p id={idErro} className="text-xs text-erro">
          {erro}
        </p>
      ) : null}
    </div>
  );
}
