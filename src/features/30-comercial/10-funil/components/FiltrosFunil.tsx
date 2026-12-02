/**
 * DMC:    FTT-30-10-20-400A
 * Título: Comercial › Funil › Filtros (tipo e vendedora)
 * BREX:   FTT-00-00-00-022A
 */
import type { TipoNegocio } from '../../00-base/schemas';

interface Props {
  readonly tipo: TipoNegocio;
  readonly setTipo: (t: TipoNegocio) => void;
  readonly vendedora: string;
  readonly setVendedora: (v: string) => void;
  readonly vendedoras: readonly string[];
  readonly travado: boolean;
}

const TIPOS: readonly { valor: TipoNegocio; rotulo: string }[] = [
  { valor: 'planejados', rotulo: 'Planejados' },
  { valor: 'soltos', rotulo: 'Móveis soltos' },
];

export function FiltrosFunil({ tipo, setTipo, vendedora, setVendedora, vendedoras, travado }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div role="tablist" aria-label="Tipo de negócio" className="inline-flex rounded-lg border border-borda bg-superficie p-1">
        {TIPOS.map((t) => (
          <button
            key={t.valor}
            role="tab"
            aria-selected={tipo === t.valor}
            onClick={() => setTipo(t.valor)}
            className={`rounded-md px-3 py-1.5 text-sm ${tipo === t.valor ? 'bg-primaria text-white' : 'text-texto-suave hover:text-texto'}`}
          >
            {t.rotulo}
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2 text-sm text-texto-suave">
        Vendedora
        <select
          value={vendedora}
          disabled={travado}
          onChange={(e) => setVendedora(e.target.value)}
          className="h-9 rounded-lg border border-borda bg-superficie px-2 text-sm text-texto"
        >
          <option value="">Todas</option>
          {vendedoras.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
      </label>
    </div>
  );
}
