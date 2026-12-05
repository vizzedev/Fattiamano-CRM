/**
 * DMC:    FTT-30-20-10-400A
 * Título: Comercial › Negócio › Barra de etapas
 * BREX:   FTT-00-00-00-022A
 */
import { etapasDoTipo } from '../../00-base/logic';
import { ROTULO_PAPEL_ETAPA } from '../../00-base/etapas';
import { ROTULO_ETAPA, type Etapa, type Negocio } from '../../00-base/schemas';
import { useComercial } from '../../00-base/store';

const DICA = ['Voltar para cá', 'Etapa atual', 'Avançar para cá'] as const;

/**
 * Etapas como uma trilha discreta: barra cheia nas que passaram, laranja na atual, clara nas próximas.
 * Ao passar o mouse (ou com o foco do teclado) a trilha acorda: cada etapa vira um botão, com a
 * dica de voltar ou avançar. É ferramenta de poucos: parada, quase não aparece.
 */
export function BarraEtapas({ negocio, aoEscolher }: { readonly negocio: Negocio; readonly aoEscolher: (e: Etapa) => void }) {
  const etapas = etapasDoTipo(negocio.tipo);
  const atual = etapas.indexOf(negocio.etapa);
  const { responsaveis } = useComercial().config;
  return (
    <ol className="trilha-etapas group/trilha deslizar-x -mx-2 flex gap-1 overflow-x-auto rounded-2xl px-2 py-1.5" aria-label="Etapas do negócio">
      {etapas.map((e, i) => {
        const lado = i < atual ? 0 : i === atual ? 1 : 2;
        const barra = lado === 1 ? 'bg-primaria' : lado === 0 ? 'bg-chumbo/70' : 'bg-borda';
        const texto = lado === 1 ? 'font-semibold text-texto' : lado === 0 ? 'text-texto' : 'text-texto-suave';
        return (
          <li key={e} className="min-w-[5.5rem] flex-1">
            <button type="button" aria-current={lado === 1 ? 'step' : undefined} onClick={() => aoEscolher(e)} title={`${ROTULO_ETAPA[e]} · ${ROTULO_PAPEL_ETAPA[responsaveis[e]]}`}
              className="trilha-etapa group/etapa flex w-full flex-col gap-1.5 rounded-xl px-2 py-1.5 text-left">
              <span aria-hidden className={`trilha-barra w-full rounded-full ${barra}`} />
              <span className={`truncate text-xs ${texto}`}>{ROTULO_ETAPA[e]}</span>
              <span aria-hidden className="trilha-dica truncate text-[10px] leading-none text-texto-suave">{DICA[lado]}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
