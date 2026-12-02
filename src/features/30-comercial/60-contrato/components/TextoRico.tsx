/**
 * DMC:    FTT-30-60-10-400A
 * Título: Comercial › Contrato › Texto com trechos em negrito
 * BREX:   FTT-00-00-00-022A
 */
/** Mostra o texto, com os trechos entre ** em negrito. */
export function TextoRico({ texto }: { readonly texto: string }) {
  return <>{texto.split('**').map((parte, i) => (i % 2 === 1 ? <strong key={i}>{parte}</strong> : <span key={i}>{parte}</span>))}</>;
}
