/**
 * DMC:    FTT-40-00-60-400A
 * Título: Pós-venda › Base › Aviso de tela de exemplo (fase 0)
 * BREX:   FTT-00-00-00-022A
 */
import { FlaskConical } from 'lucide-react';

/** Faixa no topo de toda tela da fase 0: dados fictícios, nada é gravado. */
export function AvisoExemplo({ children }: { readonly children?: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-2xl border border-dashed border-alerta/50 bg-alerta/10 px-3 py-2 text-xs text-texto">
      <FlaskConical size={14} aria-hidden className="mt-0.5 shrink-0 text-alerta" />
      <span>
        <strong>Tela de exemplo.</strong> Clientes e valores são fictícios e nada é gravado: ao recarregar, tudo volta ao começo.
        {children ? <> {children}</> : null}
      </span>
    </p>
  );
}
