/**
 * DMC:    FTT-00-10-70-400A
 * Título: Núcleo › Design system › Campo de moeda (R$ com separador de milhar enquanto digita)
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type InputHTMLAttributes } from 'react';
import { lerMoeda, mascararMoeda, moedaNoCampo } from '@/lib/mascaras';
import { useMascara } from '@/lib/useMascara';

/** O contorno de foco fica na moldura (focus-within); o do campo interno sairia torto dentro dela. */
const SEM_CONTORNO = { outline: 'none' } as const;

type Nativos = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'type' | 'inputMode'>;

interface Props extends Nativos {
  /** Valor em reais; NaN ou nulo deixa o campo vazio. */
  readonly valor: number | null;
  /** Recebe o número digitado (NaN quando vazio). */
  readonly aoMudar: (valor: number, texto: string) => void;
}

/** Campo controlado: mostra "R$" à esquerda e formata 400000 como 400.000 enquanto a pessoa digita. */
export function CampoMoeda({ valor, aoMudar, className = '', ...resto }: Props) {
  const { valor: texto, definir, registrar, onChange } = useMascara(mascararMoeda, valor === null ? '' : moedaNoCampo(valor), (novo) => aoMudar(lerMoeda(novo), novo));
  const [visto, setVisto] = useState(valor);
  // Quando o valor muda por fora (outra tela, outro usuário), o campo acompanha sem perder o que a pessoa digita.
  if (!Object.is(valor, visto)) {
    setVisto(valor);
    const externo = valor ?? Number.NaN;
    if (!Object.is(externo, lerMoeda(texto))) definir(Number.isNaN(externo) ? '' : moedaNoCampo(externo));
  }
  return (
    <span className={`clay-campo flex min-w-0 items-center gap-1.5 rounded-xl px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-petroleo ${className}`}>
      <span aria-hidden className="shrink-0 text-xs text-texto-suave">R$</span>
      <input
        {...resto}
        inputMode="decimal"
        ref={registrar}
        value={texto}
        onChange={onChange}
        className="h-full min-w-0 flex-1 bg-transparent text-right text-texto tabular-nums placeholder:text-texto-suave/70"
        style={SEM_CONTORNO}
      />
    </span>
  );
}
