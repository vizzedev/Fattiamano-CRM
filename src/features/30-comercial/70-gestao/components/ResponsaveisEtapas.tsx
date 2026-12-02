/**
 * DMC:    FTT-30-70-50-400A
 * Título: Comercial › Gestão › Perfil responsável por cada etapa do funil
 * BREX:   FTT-00-00-00-022A
 */
import { Painel } from '@/components/ui';
import { ROTULO_PAPEL_ETAPA } from '../../00-base/etapas';
import { ETAPAS_PLANEJADOS, PAPEIS_DE_ETAPA, ROTULO_ETAPA, type PapelDeEtapa, type ResponsaveisEtapa } from '../../00-base/schemas';

interface Props {
  readonly valores: ResponsaveisEtapa;
  readonly aoMudar: (v: ResponsaveisEtapa) => void;
}

export function ResponsaveisEtapas({ valores, aoMudar }: Props) {
  const escolher = (texto: string): PapelDeEtapa | undefined => PAPEIS_DE_ETAPA.find((p) => p === texto);
  return (
    <Painel titulo="Quem cuida de cada etapa do funil">
      <div className="grid gap-3 sm:grid-cols-3">
        {ETAPAS_PLANEJADOS.map((etapa) => (
          <label key={etapa} className="flex flex-col gap-1 text-xs text-texto-suave">
            {ROTULO_ETAPA[etapa]}
            <select
              value={valores[etapa]}
              onChange={(e) => { const p = escolher(e.currentTarget.value); if (p) aoMudar({ ...valores, [etapa]: p }); }}
              className="h-10 rounded-lg border border-borda bg-superficie px-2 text-sm text-texto"
            >
              {PAPEIS_DE_ETAPA.map((p) => <option key={p} value={p}>{ROTULO_PAPEL_ETAPA[p]}</option>)}
            </select>
          </label>
        ))}
      </div>
      <p className="mt-3 text-xs text-texto-suave">Vendedor(a) e projetista são as pessoas daquele negócio. Gerente e diretoria valem para a equipe toda.</p>
    </Painel>
  );
}
