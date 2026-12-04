/**
 * DMC:    FTT-00-10-20-400A
 * Título: Núcleo › Design system › Campo de formulário (senha com botão de olho para mostrar)
 * BREX:   FTT-00-00-00-022A
 */
import { useId, useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  readonly rotulo: string;
  readonly erro?: string | undefined;
  /** No React 19 a ref chega como prop e vai para o input (usada pelas máscaras para manter o cursor). */
  readonly ref?: React.Ref<HTMLInputElement> | undefined;
}

interface PropsOlho {
  readonly visivel: boolean;
  readonly alternar: () => void;
}

function BotaoOlho({ visivel, alternar }: PropsOlho) {
  const Icone = visivel ? EyeOff : Eye;
  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={visivel ? 'Esconder senha' : 'Mostrar senha'}
      aria-pressed={visivel}
      className="absolute inset-y-0 right-1 my-auto flex h-9 w-9 items-center justify-center rounded-full text-texto-suave transition hover:text-texto"
    >
      <Icone className="h-4 w-4" aria-hidden />
    </button>
  );
}

export function Campo({ rotulo, erro, className = '', type, ...resto }: Props) {
  const id = useId();
  const idErro = `${id}-erro`;
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const ehSenha = type === 'password';
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-texto">
        {rotulo}
      </label>
      <div className="relative">
        <input
          id={id}
          type={ehSenha && senhaVisivel ? 'text' : type}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? idErro : undefined}
          className={`clay-campo h-11 w-full rounded-2xl px-4 text-sm text-texto placeholder:text-texto-suave/70 focus:border-petroleo focus:outline-none ${ehSenha ? 'pr-11' : ''} ${erro ? 'border-erro' : ''} ${className}`}
          {...resto}
        />
        {ehSenha ? <BotaoOlho visivel={senhaVisivel} alternar={() => setSenhaVisivel((v) => !v)} /> : null}
      </div>
      {erro ? (
        <p id={idErro} className="text-xs text-erro">
          {erro}
        </p>
      ) : null}
    </div>
  );
}
