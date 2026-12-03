/**
 * DMC:    FTT-00-10-40-400A
 * Título: Núcleo › Design system › Logo animado (o "F/" abre e a barra revela o nome)
 * BREX:   FTT-00-00-00-022A
 */

/* Geometria tirada dos PNGs da marca (logo 636 × 92 px; símbolo F/ reduzido à mesma altura).
 * A barra do símbolo, posta ao lado do F do logo, vai de 10,74% a 12,2% no topo e de 7,01% a
 * 8,48% na base. Ela desliza para a direita e, à esquerda dela, as letras aparecem.
 * O movimento usa a variável --logo-t, animada em tokens.css (.logo-animado e .logo-abertura). */
const BARRA = 'polygon(10.74% 0, 12.2% 0, 8.48% 100%, 7.01% 100%)';
const LETRAS = 'polygon(0 0, calc(10.74% + var(--logo-t)) 0, calc(7.01% + var(--logo-t)) 100%, 0 100%)';

type Variante = 'branco' | 'terracota';

const COR_BARRA: Readonly<Record<Variante, string>> = {
  branco: '#ffffff',
  terracota: '#b14b25', /* Mesma cor do PNG do logo */
};

interface Props {
  readonly variante: Variante;
  readonly className?: string;
  /** Abertura do login: o F/ cresce no centro antes de abrir o nome (ver tokens.css). */
  readonly abertura?: boolean;
}

export function LogoAnimado({ variante, className = '', abertura = false }: Props) {
  return (
    <div role="img" aria-label="Fattiamano" className={`${abertura ? 'logo-abertura' : 'logo-animado'} relative aspect-[636/92] ${className}`}>
      <img src={`/marca/logo-${variante}.png`} alt="" className="absolute inset-0 h-full w-full" style={{ clipPath: LETRAS }} />
      <span
        aria-hidden
        className="logo-animado-barra absolute inset-0"
        style={{ clipPath: BARRA, backgroundColor: COR_BARRA[variante], transform: 'translateX(var(--logo-t))' }}
      />
    </div>
  );
}
