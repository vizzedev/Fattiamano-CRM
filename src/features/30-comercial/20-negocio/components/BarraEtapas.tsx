/**
 * DMC:    FTT-30-20-10-400A
 * Título: Comercial › Negócio › Barra de etapas
 * BREX:   FTT-00-00-00-022A
 */
import { etapasDoTipo } from '../../00-base/logic';
import { ROTULO_PAPEL_ETAPA } from '../../00-base/etapas';
import { ROTULO_ETAPA, type Etapa, type Negocio } from '../../00-base/schemas';
import { useComercial } from '../../00-base/store';

/** Etapas como uma trilha: barra cheia nas que passaram, laranja na atual, clara nas próximas. */
export function BarraEtapas({ negocio, aoEscolher }: { readonly negocio: Negocio; readonly aoEscolher: (e: Etapa) => void }) {
  const etapas = etapasDoTipo(negocio.tipo);
  const atual = etapas.indexOf(negocio.etapa);
  const { responsaveis } = useComercial().config;
  return (
    <ol className="deslizar-x flex gap-1.5 overflow-x-auto pb-1" aria-label="Etapas do negócio">
      {etapas.map((e, i) => {
        const barra = i === atual ? 'bg-primaria' : i < atual ? 'bg-chumbo/70' : 'bg-borda';
        const texto = i === atual ? 'font-semibold text-texto' : i < atual ? 'text-texto' : 'text-texto-suave';
        return (
          <li key={e} className="min-w-[5.5rem] flex-1">
            <button type="button" aria-current={i === atual ? 'step' : undefined} onClick={() => aoEscolher(e)} title={`${ROTULO_ETAPA[e]} · ${ROTULO_PAPEL_ETAPA[responsaveis[e]]}`}
              className="group/etapa flex w-full flex-col gap-1.5 rounded-lg px-0.5 py-1 text-left">
              <span aria-hidden className={`h-1.5 w-full rounded-full transition-[filter] group-hover/etapa:brightness-90 ${barra}`} />
              <span className={`truncate text-xs ${texto}`}>{ROTULO_ETAPA[e]}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
