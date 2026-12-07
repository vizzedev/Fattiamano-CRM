/**
 * DMC:    FTT-40-10-12-300A
 * Título: Pós-venda › Funil › Filtro de pessoas e visão guardados no endereço (funil e workspace da etapa)
 * BREX:   FTT-00-00-00-022A
 */
import { useSearchParams } from 'react-router-dom';
import type { Visao } from '@/features/30-comercial';

/** Pessoas e visão no endereço: voltar e recarregar não perdem o filtro. */
export function useFiltroPos() {
  const [params, setParams] = useSearchParams();
  const pessoas = params.getAll('pessoa');
  const visao: Visao = params.get('visao') === 'tabela' ? 'tabela' : 'kanban';
  const mudar = (novo: { readonly pessoas?: readonly string[]; readonly visao?: Visao }) => {
    const p = new URLSearchParams();
    for (const pessoa of novo.pessoas ?? pessoas) p.append('pessoa', pessoa);
    const v = novo.visao ?? visao;
    if (v === 'tabela') p.set('visao', v);
    setParams(p, { replace: true });
  };
  const busca = params.toString() ? `?${params.toString()}` : '';
  return { pessoas, visao, mudar, busca };
}

