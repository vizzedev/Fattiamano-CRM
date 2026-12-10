/**
 * DMC:    FTT-40-10-12-300A
 * Título: Operação › Funil › Filtro de pessoas, clientes e visão guardados no endereço (funil e workspace da etapa)
 * BREX:   FTT-00-00-00-022A
 */
import { useSearchParams } from 'react-router-dom';
import { passaNoFiltro, type Visao } from '@/features/30-comercial';

/** Pessoas, clientes e visão no endereço: voltar e recarregar não perdem o filtro. */
export function useFiltroOp() {
  const [params, setParams] = useSearchParams();
  const pessoas = params.getAll('pessoa');
  const clientes = params.getAll('cliente');
  const visao: Visao = params.get('visao') === 'tabela' ? 'tabela' : 'kanban';
  const mudar = (novo: { readonly pessoas?: readonly string[]; readonly clientes?: readonly string[]; readonly visao?: Visao }) => {
    const p = new URLSearchParams();
    for (const pessoa of novo.pessoas ?? pessoas) p.append('pessoa', pessoa);
    for (const cliente of novo.clientes ?? clientes) p.append('cliente', cliente);
    const v = novo.visao ?? visao;
    if (v === 'tabela') p.set('visao', v);
    setParams(p, { replace: true });
  };
  const busca = params.toString() ? `?${params.toString()}` : '';
  const filtrar = (o: { readonly vendedora: string; readonly projetista: string; readonly cliente: string }) => passaNoFiltro(pessoas, clientes, [o.vendedora, o.projetista], o.cliente);
  return { pessoas, clientes, visao, mudar, busca, filtrar };
}

