/**
 * DMC:    FTT-30-10-06-300A
 * Título: Comercial › Funil › Contexto do funil no endereço (funil, pessoa, cliente, visão) e memória da rolagem
 * BREX:   FTT-00-00-00-022A
 */
import { useEffect, type RefObject } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Perfil } from '@/features/10-acesso';
import { rolarPara } from '@/lib/rolagemSuave';
import type { Negocio } from '../00-base/schemas';
import { clienteDe, useComercial } from '../00-base/store';
import { nomesDoPerfil } from '../00-base/edicao';
import { lerContexto, paramsDoContexto, passaNoFiltro, type ContextoFunil, type Visao } from './logic';

const CHAVE_VISAO = 'ftt-visao-funil';

function lerVisao(): Visao {
  try { return localStorage.getItem(CHAVE_VISAO) === 'tabela' ? 'tabela' : 'kanban'; } catch { return 'kanban'; }
}

function gravarVisao(v: Visao): void {
  try { localStorage.setItem(CHAVE_VISAO, v); } catch { /* sem armazenamento: só não lembra */ }
}

export interface Contexto extends ContextoFunil {
  /** Projetista (e vendedor, quando os Parâmetros não deixam ver o funil todo) não escolhe pessoa: vê os seus. */
  readonly travado: boolean;
  /** Nomes da pessoa logada na equipe, para o atalho "Só os meus" do vendedor; vazio para os outros perfis. */
  readonly meus: readonly string[];
  /** Texto do chip travado. */
  readonly rotuloTravado: string;
  /** "?funil=…&pessoa=…&cliente=…&visao=…" para levar o contexto nos links. */
  readonly busca: string;
  readonly mudar: (m: Partial<ContextoFunil>) => void;
  readonly filtrar: (n: Negocio) => boolean;
}

/**
 * Vendedor e projetista com cadastro ligado ao login veem o que o banco devolve para eles (o RLS já
 * recorta). Sem cadastro ligado (protótipo com dados de exemplo), o filtro usa o primeiro nome, como antes.
 */
export function useContextoFunil(perfil: Perfil): Contexto {
  const [params, setParams] = useSearchParams();
  const { profissionais, clientes, config } = useComercial();
  const ctx = lerContexto(params, lerVisao());
  const vendedor = perfil.papel === 'vendedor';
  const travado = perfil.papel === 'projetista' || (vendedor && config.vendedorVeTodoFunil === false);
  const ligado = profissionais.some((p) => p.perfilId === perfil.id);
  const primeiroNome = perfil.nome.split(' ')[0] ?? '';
  const pessoas = travado ? (ligado ? [] : [primeiroNome]) : ctx.pessoas;
  const atual: ContextoFunil = { ...ctx, pessoas };
  function mudar(m: Partial<ContextoFunil>): void {
    if (m.visao) gravarVisao(m.visao);
    setParams(paramsDoContexto({ ...atual, ...m }), { replace: true });
  }
  return {
    ...atual,
    travado,
    meus: vendedor && !travado ? nomesDoPerfil(perfil, profissionais) : [],
    rotuloTravado: ligado ? 'Seus negócios' : primeiroNome,
    busca: `?${paramsDoContexto(atual).toString()}`,
    mudar,
    filtrar: (n) => passaNoFiltro(pessoas, atual.clientes, [n.vendedora, n.projetista], nomeDoCliente(clientes, n)),
  };
}

/** Nome do cliente como o card mostra; sem cadastro achado, o título do negócio. */
export function nomeDoCliente(clientes: Parameters<typeof clienteDe>[0], n: Negocio): string {
  return clienteDe(clientes, n.clienteId)?.nome ?? n.titulo;
}

interface Posicao {
  readonly x: number;
  readonly y: number;
}

function lerPosicao(chave: string): Posicao | null {
  try {
    const bruto = sessionStorage.getItem(chave);
    if (!bruto) return null;
    const v: unknown = JSON.parse(bruto);
    const x: unknown = typeof v === 'object' && v !== null ? Reflect.get(v, 'x') : undefined;
    const y: unknown = typeof v === 'object' && v !== null ? Reflect.get(v, 'y') : undefined;
    return typeof x === 'number' && typeof y === 'number' ? { x, y } : null;
  } catch { return null; }
}

function gravarPosicao(chave: string, p: Posicao): void {
  try { sessionStorage.setItem(chave, JSON.stringify(p)); } catch { /* sem armazenamento: só não lembra */ }
}

/**
 * Guarda a rolagem lateral do quadro e a altura da página nesta aba, por endereço, e devolve as duas ao
 * voltar. A restauração espera um quadro: a moldura leva a página ao topo a cada troca de rota.
 */
export function useMemoriaDeRolagem(chave: string, quadro: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = quadro.current;
    const salva = lerPosicao(chave);
    const restaurar = requestAnimationFrame(() => {
      if (!salva) return;
      el?.scrollTo({ left: salva.x, behavior: 'instant' });
      rolarPara(salva.y);
    });
    let pendente = 0;
    const anotar = () => {
      cancelAnimationFrame(pendente);
      pendente = requestAnimationFrame(() => gravarPosicao(chave, { x: el?.scrollLeft ?? 0, y: window.scrollY }));
    };
    el?.addEventListener('scroll', anotar, { passive: true });
    window.addEventListener('scroll', anotar, { passive: true });
    return () => {
      cancelAnimationFrame(restaurar);
      cancelAnimationFrame(pendente);
      el?.removeEventListener('scroll', anotar);
      window.removeEventListener('scroll', anotar);
    };
  }, [chave, quadro]);
}
