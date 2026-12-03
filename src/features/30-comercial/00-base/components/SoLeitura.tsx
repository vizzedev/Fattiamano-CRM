/**
 * DMC:    FTT-30-00-20-410A
 * Título: Comercial › Base › Modo "só ver" (matriz de permissões): trava os controles e avisa
 * BREX:   FTT-00-00-00-022A
 *
 * Um fieldset desativado trava de uma vez todos os campos e botões de dentro; links continuam funcionando.
 * "contents" faz o fieldset não ocupar caixa nenhuma, então o layout fica igual.
 */
import type { ReactNode } from 'react';
import { Eye } from 'lucide-react';

export function SoLeitura({ editar, children }: { readonly editar: boolean; readonly children: ReactNode }) {
  return <fieldset disabled={!editar} className="contents">{children}</fieldset>;
}

interface PropsAviso {
  readonly texto?: string;
  /** false esconde o aviso (quem pode editar não precisa dele). */
  readonly mostrar?: boolean;
}

export function AvisoSoLeitura({ texto = 'Seu perfil só vê esta tela. Para mudar algo, fale com a gestão.', mostrar = true }: PropsAviso) {
  if (!mostrar) return null;
  return (
    <p className="flex items-start gap-2 rounded-2xl bg-petroleo/10 p-3 text-sm text-petroleo">
      <Eye size={16} aria-hidden className="mt-0.5 shrink-0" /> <span>{texto}</span>
    </p>
  );
}
