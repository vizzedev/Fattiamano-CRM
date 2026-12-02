/**
 * DMC:    FTT-10-10-10-300A
 * Título: Identidade e acesso › Sessão › Hook da sessão atual
 * BREX:   FTT-00-00-00-022A
 */
import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { buscarPerfilAtual } from './api';

export function useSessao() {
  const cliente = useQueryClient();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(() => {
      void cliente.invalidateQueries({ queryKey: ['perfil-atual'] });
    });
    return () => data.subscription.unsubscribe();
  }, [cliente]);

  return useQuery({ queryKey: ['perfil-atual'], queryFn: buscarPerfilAtual, retry: false, staleTime: 5 * 60_000 });
}
