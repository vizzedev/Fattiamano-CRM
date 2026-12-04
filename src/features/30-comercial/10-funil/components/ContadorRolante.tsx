/**
 * DMC:    FTT-30-10-19-400A
 * Título: Comercial › Funil › Contador de cards da coluna que rola para cima ou para baixo quando muda
 * BREX:   FTT-00-00-00-022A
 *
 * Quando um card entra na coluna, o número antigo sobe e sai e o novo sobe de baixo; quando sai, o
 * contrário. Rápido e suave (tokens.css: .contador-rolante). Sem animação para quem pediu menos movimento.
 */
import { useState } from 'react';

interface Giro {
  readonly de: number;
  readonly sobe: boolean;
  readonly vez: number;
}

export function ContadorRolante({ valor }: { readonly valor: number }) {
  const [ultimo, setUltimo] = useState(valor);
  const [giro, setGiro] = useState<Giro | null>(null);
  // Guarda o número anterior durante a troca (ajuste de estado na renderização, sem efeito).
  if (valor !== ultimo) {
    setGiro({ de: ultimo, sobe: valor > ultimo, vez: (giro?.vez ?? 0) + 1 });
    setUltimo(valor);
  }
  const sentido = giro?.sobe ? 'sobe' : 'desce';
  return (
    <span className="contador-rolante">
      {giro ? <span key={`sai-${giro.vez}`} aria-hidden className={`contador-sai ${sentido}`} onAnimationEnd={() => setGiro(null)}>{giro.de}</span> : null}
      <span key={`entra-${giro?.vez ?? 0}`} className={giro ? `contador-entra ${sentido}` : undefined}>{valor}</span>
    </span>
  );
}
