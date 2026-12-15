/**
 * DMC:    FTT-30-00-80-300A
 * Título: Comercial › Base › Quem altera cada negócio (vendedor vê o funil todo, mas só mexe nos seus)
 * BREX:   FTT-00-00-00-022A
 *
 * Pedido de 15/12: o vendedor passa a ver o funil todo (parâmetro "vendedorVeTodoFunil", padrão sim), mas
 * continua alterando só os próprios negócios. O banco confere a mesma regra (migração 15); aqui a tela trava
 * os controles antes, para ninguém tentar mexer e levar um erro.
 */
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Perfil } from '@/features/10-acesso';
import type { Negocio, Profissional } from './schemas';
import { useComercial } from './store';

/** Nomes da pessoa logada na equipe (um login pode ter um cadastro por tipo). Sem cadastro ligado, o primeiro nome. */
export function nomesDoPerfil(perfil: Pick<Perfil, 'id' | 'nome'>, profissionais: readonly Pick<Profissional, 'perfilId' | 'nome'>[]): readonly string[] {
  const ligados = profissionais.filter((p) => p.perfilId === perfil.id).map((p) => p.nome);
  return ligados.length > 0 ? ligados : [perfil.nome.split(' ')[0] ?? ''];
}

/** Vendedor altera só os negócios em que é a vendedora; os outros perfis seguem a matriz de permissões. */
export function alteraONegocio(papel: Perfil['papel'], meusNomes: readonly string[], n: Pick<Negocio, 'vendedora'>): boolean {
  return papel !== 'vendedor' || meusNomes.includes(n.vendedora);
}

type Regra = (n: Pick<Negocio, 'vendedora'>) => boolean;
const Contexto = createContext<Regra>(() => true);

export function ProvedorEdicao({ perfil, children }: { readonly perfil: Perfil; readonly children: ReactNode }) {
  const { profissionais } = useComercial();
  const regra = useMemo<Regra>(() => {
    const meus = nomesDoPerfil(perfil, profissionais);
    return (n) => alteraONegocio(perfil.papel, meus, n);
  }, [perfil, profissionais]);
  return <Contexto.Provider value={regra}>{children}</Contexto.Provider>;
}

/** true se a pessoa logada pode alterar este negócio (além do que a matriz de permissões já pede). */
export function useAlteraNegocio(): Regra {
  return useContext(Contexto);
}

/** Aviso quando alguém tenta mexer num negócio que não é seu. */
export function avisoDeOutro(n: Pick<Negocio, 'vendedora'>): string {
  return `Este negócio é de ${n.vendedora || 'outra pessoa'}: você vê, mas só a dona do negócio e a gestão alteram.`;
}
