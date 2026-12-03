/**
 * DMC:    FTT-00-10-50-400A
 * Título: Núcleo › Design system › Logo do menu lateral (o nome se recolhe em "F/" e volta, com animação)
 * BREX:   FTT-00-00-00-022A
 */
import type { CSSProperties } from 'react';

/* O logo branco (636 × 92 px) cortado em fatias verticais, uma por letra. A barra do "F/" é
 * desenhada por cima (mesma geometria do LogoAnimado). Os tempos de cada letra acompanham a
 * barra, que varre o nome com a curva de tokens.css (.lm-*): cada letra sai quando a barra
 * passa por ela (ao recolher) e entra quando a barra passa (ao abrir). */
const CORTES = [0, 47, 108, 160, 214, 245, 320, 423, 495, 569, 636] as const;
/** Instante (ms) em que a barra passa por cima de cada letra, da 1 (A) à 9 (O). */
const PASSA_RECOLHER = [605, 507, 462, 437, 414, 384, 358, 331, 289] as const;
const PASSA_ABRIR = [296, 359, 388, 404, 421, 447, 478, 516, 580] as const;
/** A animação roda em 32,5% do tempo em que os instantes acima foram medidos (tokens.css usa o mesmo ritmo). */
const RITMO = 0.325;
const BARRA = 'polygon(10.74% 0, 12.2% 0, 8.48% 100%, 7.01% 100%)';

/** Estilo com variáveis CSS próprias (--i, --lm-atraso) lidas em tokens.css. */
interface EstiloComVariaveis extends CSSProperties {
  readonly [variavel: `--${string}`]: string | number;
}

function pct(px: number): string {
  return `${((px / 636) * 100).toFixed(3)}%`;
}

interface PropsLetra {
  readonly i: number;
  readonly reduzido: boolean;
}

function Letra({ i, reduzido }: PropsLetra) {
  const esq = CORTES[i] ?? 0;
  const dir = CORTES[i + 1] ?? 636;
  const passa = (reduzido ? PASSA_RECOLHER : PASSA_ABRIR)[i - 1] ?? 0;
  const estilo: EstiloComVariaveis = {
    '--i': i,
    '--lm-atraso': `${Math.round((reduzido ? passa - 90 : passa - 10) * RITMO)}ms`,
    clipPath: `inset(0 calc(100% - ${pct(dir)}) 0 ${pct(esq)})`,
    transformOrigin: `${pct((esq + dir) / 2)} 70%`,
  };
  const espaco: EstiloComVariaveis = { '--i': i };
  return (
    <span className="lm-espaco absolute inset-0" style={espaco}>
      <span className="lm-onda-alvo absolute inset-0">
      <img src="/marca/logo-branco.png" alt="" draggable={false} className={`absolute inset-0 h-full w-full ${i === 0 ? '' : 'lm-letra'}`} style={estilo} />
      <span className="lm-cor absolute inset-0" style={{ clipPath: estilo.clipPath }} />
      </span>
    </span>
  );
}

interface Props {
  /** true mostra só o "F/"; false mostra o nome por extenso. */
  readonly reduzido: boolean;
  /** Só anima depois que a pessoa troca o estado (na carga, o logo já aparece pronto). */
  readonly animar: boolean;
  /** Muda a cada passada do mouse: a onda terracota corre pelas letras uma vez. */
  readonly onda?: number;
  /** Muda a cada clique: o logo desliza um pouco e volta. */
  readonly pulso?: number;
}

export function LogoMenu({ reduzido, animar, onda = 0, pulso = 0 }: Props) {
  return (
    <span aria-hidden className={`lm ${reduzido ? 'lm-reduzido' : 'lm-extenso'} ${animar ? 'lm-animar' : ''} relative block aspect-[636/92] w-40 shrink-0`}>
      {/* Duas classes iguais alternadas: trocar o nome da animação a faz rodar de novo, sem remontar o logo. */}
      <span className={`absolute inset-0 ${pulso > 0 ? `lm-pulso-${pulso % 2}` : ''}`}>
      <span className={`lm-caixa absolute inset-0 ${onda > 0 ? `lm-onda-${onda % 2}` : ''}`}>
        {CORTES.slice(0, -1).map((_, i) => <Letra key={i} i={i} reduzido={reduzido} />)}
        <span className="lm-barra absolute inset-0 bg-white" style={{ clipPath: BARRA }} />
        <span className="lm-brilho absolute inset-0" />
      </span>
      </span>
    </span>
  );
}
