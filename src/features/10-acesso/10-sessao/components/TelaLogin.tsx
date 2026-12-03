/**
 * DMC:    FTT-10-10-00-400A
 * Título: Identidade e acesso › Sessão › Tela de login (abertura com o logo animado)
 * BREX:   FTT-00-00-00-022A
 */
import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Botao, Campo, LogoAnimado } from '@/components/ui';
import { supabaseSemConfig } from '@/lib/supabase';
import { entrar } from '../api';
import { loginSchema } from '../schemas';

interface Erros {
  readonly email?: string | undefined;
  readonly senha?: string | undefined;
}

/** Põe o logo no centro da tela durante a abertura: grava em --logo-y0 a distância até o
 * meio da janela; a animação (tokens.css) parte dali e sobe até o lugar dele. */
function useCentralizarAbertura() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const elemento = ref.current;
    if (!elemento) return;
    const caixa = elemento.getBoundingClientRect();
    const escala = Number(getComputedStyle(document.documentElement).getPropertyValue('--escala')) || 1;
    elemento.style.setProperty('--logo-y0', `${window.innerHeight / escala / 2 - (caixa.top + caixa.height / 2)}px`);
  }, []);
  return ref;
}

export function TelaLogin() {
  const refLogo = useCentralizarAbertura();
  const cliente = useQueryClient();
  const [erros, setErros] = useState<Erros>({});
  const login = useMutation({
    mutationFn: entrar,
    onSuccess: () => cliente.invalidateQueries({ queryKey: ['perfil-atual'] }),
  });

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const form = new FormData(evento.currentTarget);
    const resultado = loginSchema.safeParse({ email: form.get('email'), senha: form.get('senha') });
    if (!resultado.success) {
      const campos = resultado.error.flatten().fieldErrors;
      setErros({ email: campos.email?.[0], senha: campos.senha?.[0] });
      return;
    }
    setErros({});
    login.mutate(resultado.data);
  }

  return (
    <main className="relative flex altura-tela flex-col items-center justify-center overflow-hidden bg-chumbo px-4 py-10">
      <div ref={refLogo}>
        <LogoAnimado abertura variante="branco" className="w-[min(30rem,82vw)]" />
      </div>

      <section className="login-surgir clay mt-10 w-full max-w-sm rounded-3xl p-7 text-texto">
        <h1 className="text-xl font-semibold">Entrar</h1>
        <p className="mt-1 text-sm text-texto-suave">Use o e-mail e a senha cadastrados pela diretoria.</p>

        {supabaseSemConfig ? (
          <p role="alert" className="mt-6 rounded-lg border border-alerta/40 bg-alerta/10 p-3 text-sm">
            O banco de dados ainda não está configurado neste ambiente. Cadastre SUPABASE_URL e SUPABASE_ANON_KEY.
          </p>
        ) : null}

        <form onSubmit={enviar} noValidate className="mt-6 flex flex-col gap-5">
          <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" erro={erros.email} />
          <Campo rotulo="Senha" name="senha" type="password" autoComplete="current-password" erro={erros.senha} />
          {login.error ? (
            <p role="alert" className="rounded-lg bg-erro/10 p-3 text-sm text-erro">
              {login.error.message}
            </p>
          ) : null}
          <Botao type="submit" disabled={login.isPending} className="mt-2 h-11">
            {login.isPending ? 'Entrando…' : 'Entrar'}
          </Botao>
        </form>
        <p className="mt-5 text-xs text-texto-suave">Esqueceu a senha? Peça à diretoria para redefinir.</p>
      </section>

      <p className="login-surgir mt-8 text-xs text-white/50">Comercial · Projeto · Pós-venda · Financeiro</p>
      <div aria-hidden className="absolute right-0 bottom-0 h-32 w-32 bg-primaria [clip-path:polygon(100%_0,100%_100%,0_100%)]" />
    </main>
  );
}
