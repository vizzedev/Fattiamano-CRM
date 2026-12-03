/**
 * DMC:    FTT-30-20-10-400A
 * Título: Comercial › Negócio › Barra de etapas
 * BREX:   FTT-00-00-00-022A
 */
import { etapasDoTipo } from '../../00-base/logic';
import { ROTULO_PAPEL_ETAPA } from '../../00-base/etapas';
import { ROTULO_ETAPA, type Etapa, type Negocio } from '../../00-base/schemas';
import { useComercial } from '../../00-base/store';

export function BarraEtapas({ negocio, aoEscolher }: { readonly negocio: Negocio; readonly aoEscolher: (e: Etapa) => void }) {
  const etapas = etapasDoTipo(negocio.tipo);
  const atual = etapas.indexOf(negocio.etapa);
  const { responsaveis } = useComercial().config;
  return (
    <ol className="flex gap-1 overflow-x-auto pb-1" aria-label="Etapas do negócio">
      {etapas.map((e, i) => {
        const estilo = i === atual ? 'clay-primario text-white' : i < atual ? 'bg-chumbo/80 text-white' : 'bg-borda/60 text-texto-suave hover:bg-borda';
        return (
          <li key={e} className="min-w-fit flex-1">
            <button
              type="button"
              aria-current={i === atual ? 'step' : undefined}
              onClick={() => aoEscolher(e)}
              className={`w-full rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap ${estilo}`}
            >
              {ROTULO_ETAPA[e]}
              <span className="block text-[10px] font-normal opacity-80">{ROTULO_PAPEL_ETAPA[responsaveis[e]]}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
