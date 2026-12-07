/**
 * DMC:    FTT-40-20-50-400A
 * Título: Pós-venda › Obra › Trilha das etapas da obra, no desenho da trilha do negócio comercial
 * BREX:   FTT-00-00-00-022A
 *
 * Barra cheia nas etapas que passaram, laranja na atual, clara nas próximas; ao passar o mouse a
 * trilha acorda e cada etapa vira botão, com a dica de voltar ou avançar.
 */
import { ETAPAS_POS, RESPONSAVEL_ETAPA_POS, ROTULO_ETAPA_POS, type EtapaPos } from '../schemas';

const DICA = ['Voltar para cá', 'Etapa atual', 'Avançar para cá'] as const;
const BARRA = ['bg-chumbo/70', 'bg-primaria', 'bg-borda'] as const;
const TEXTO = ['text-texto', 'font-semibold text-texto', 'text-texto-suave'] as const;

export function TrilhaObra({ etapa, aoEscolher }: { readonly etapa: EtapaPos; readonly aoEscolher: (e: EtapaPos) => void }) {
  const atual = ETAPAS_POS.indexOf(etapa);
  return (
    <ol className="trilha-etapas group/trilha deslizar-x -mx-2 flex gap-1 overflow-x-auto rounded-2xl px-2 py-1.5" aria-label="Etapas da obra">
      {ETAPAS_POS.map((e, i) => {
        const lado = i < atual ? 0 : i === atual ? 1 : 2;
        return (
          <li key={e} className="min-w-[5.5rem] flex-1">
            <button type="button" aria-current={lado === 1 ? 'step' : undefined} onClick={() => aoEscolher(e)} title={`${ROTULO_ETAPA_POS[e]} · ${RESPONSAVEL_ETAPA_POS[e]}`}
              className="trilha-etapa group/etapa flex w-full flex-col gap-1.5 rounded-xl px-2 py-1.5 text-left">
              <span aria-hidden className={`trilha-barra w-full rounded-full ${BARRA[lado]}`} />
              <span className={`truncate text-xs ${TEXTO[lado]}`}>{ROTULO_ETAPA_POS[e]}</span>
              <span aria-hidden className="trilha-dica truncate text-[10px] leading-none text-texto-suave">{DICA[lado]}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
