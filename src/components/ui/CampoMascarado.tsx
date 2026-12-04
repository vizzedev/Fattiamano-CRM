/**
 * DMC:    FTT-00-10-80-400A
 * Título: Núcleo › Design system › Campos com máscara de CPF/CNPJ e telefone (para formulários lidos por FormData)
 * BREX:   FTT-00-00-00-022A
 */
import { mascararDocumento, mascararTelefone } from '@/lib/mascaras';
import { useMascara } from '@/lib/useMascara';
import { Campo } from './Campo';

interface Props {
  readonly rotulo: string;
  readonly name: string;
  readonly inicial?: string | undefined;
  readonly erro?: string | undefined;
  readonly placeholder?: string | undefined;
  /** Avisa que a pessoa mexeu (ex.: para limpar o erro do campo). */
  readonly aoMudar?: ((texto: string) => void) | undefined;
}

/** CPF ou CNPJ formatado enquanto digita. Com tipo, fica preso a CPF (pf) ou CNPJ (pj); sem tipo, decide pelo tamanho. */
export function CampoDocumento({ tipo, rotulo, name, inicial = '', erro, placeholder, aoMudar }: Props & { readonly tipo?: 'pf' | 'pj' | undefined }) {
  const { valor, registrar, onChange } = useMascara((t) => mascararDocumento(t, tipo), inicial, aoMudar);
  const exemplo = tipo === 'pj' ? '00.000.000/0000-00' : tipo === 'pf' ? '000.000.000-00' : 'CPF ou CNPJ';
  return <Campo rotulo={rotulo} name={name} inputMode="numeric" placeholder={placeholder ?? exemplo} erro={erro} ref={registrar} value={valor} onChange={onChange} />;
}

/** Telefone com DDD: (67) 99999-9999. */
export function CampoTelefone({ rotulo, name, inicial = '', erro, placeholder, aoMudar }: Props) {
  const { valor, registrar, onChange } = useMascara(mascararTelefone, inicial, aoMudar);
  return <Campo rotulo={rotulo} name={name} inputMode="tel" autoComplete="tel" placeholder={placeholder ?? '(67) 99999-9999'} erro={erro} ref={registrar} value={valor} onChange={onChange} />;
}
