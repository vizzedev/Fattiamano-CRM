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

type Nativos = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'onFocus' | 'onBlur' | 'onKeyDown' | 'type' | 'inputMode'>;

interface Props extends Nativos {
  /** Valor em reais; NaN ou nulo deixa o campo vazio. */
  readonly valor: number | null;
  /** Recebe o número a cada tecla (NaN quando vazio). */
  readonly aoMudar?: ((valor: number) => void) | undefined;
  /** Recebe o número ao sair do campo ou apertar Enter: para valores que recalculam outros (ex.: desconto). */
  readonly aoConfirmar?: ((valor: number) => void) | undefined;
}

/** Campo controlado: mostra "R$" à esquerda e os centavos sempre ("400000" vira 4.000,00), como nos apps de banco. */
export function CampoMoeda({ valor, aoMudar, aoConfirmar, className = '', ...resto }: Props) {
  const { valor: texto, definir, registrar, onChange } = useMascara(mascararMoeda, valor === null ? '' : moedaNoCampo(valor), (novo) => aoMudar?.(lerMoeda(novo)));
  const [visto, setVisto] = useState<number | null | undefined>(valor);
  const [focado, setFocado] = useState(false);
  // Quando o valor muda por fora (outra tela, outro usuário, o cálculo), o campo acompanha; enquanto a pessoa digita, não.
  if (!focado && !Object.is(valor, visto)) {
    setVisto(valor);
    const externo = valor ?? Number.NaN;
    if (!Object.is(externo, lerMoeda(texto))) definir(Number.isNaN(externo) ? '' : moedaNoCampo(externo));
  }
  const sair = () => {
    aoConfirmar?.(lerMoeda(texto));
    setFocado(false);
    setVisto(undefined); // força reler o valor de fora (já com o arredondamento do cálculo)
  };
  return (
    <span className={`clay-campo flex min-w-0 items-center gap-1.5 rounded-xl px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-petroleo ${className}`}>
      <span aria-hidden className="shrink-0 text-xs text-texto-suave">R$</span>
      <input
        {...resto}
        inputMode="decimal"
        ref={registrar}
        value={texto}
        onChange={onChange}
        onFocus={() => setFocado(true)}
        onBlur={sair}
        onKeyDown={(e) => { if (e.key === 'Enter' && aoConfirmar) e.currentTarget.blur(); }}
        className="h-full min-w-0 flex-1 bg-transparent text-right text-texto tabular-nums placeholder:text-texto-suave/70"
        style={SEM_CONTORNO}
      />
    </span>
  );
}
