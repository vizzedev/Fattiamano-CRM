/**
 * DMC:    FTT-10-10-00-400A
 * Título: Identidade e acesso › Sessão › Tela de login
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Botao, Campo } from '@/components/ui';
import { supabaseSemConfig } from '@/lib/supabase';
import { entrar } from '../api';
import { loginSchema } from '../schemas';

interface Erros {
  readonly email?: string | undefined;
  readonly senha?: string | undefined;
}

export function TelaLogin() {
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
    <main className="grid altura-tela lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden flex-col justify-between bg-chumbo p-12 text-white lg:flex">
        <img src="/marca/logo-branco.png" alt="Fattiamano" className="w-56" />
        <div className="max-w-md">
          <p className="text-3xl font-light leading-snug">Do primeiro contato à última assistência, cada cliente em um só lugar.</p>
          <p className="mt-4 text-sm text-white/60">Comercial · Projeto · Pós-venda · Financeiro</p>
        </div>
        <div aria-hidden className="absolute right-0 bottom-0 h-40 w-40 bg-primaria [clip-path:polygon(100%_0,100%_100%,0_100%)]" />
      </section>

      <section className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <img src="/marca/logo-terracota.png" alt="Fattiamano" className="mb-10 w-44 lg:hidden" />
          <h1 className="text-2xl font-semibold">Entrar</h1>
          <p className="mt-1 text-sm text-texto-suave">Use o e-mail e a senha cadastrados pela diretoria.</p>

          {supabaseSemConfig ? (
            <p role="alert" className="mt-6 rounded-lg border border-alerta/40 bg-alerta/10 p-3 text-sm">
              O banco de dados ainda não está configurado neste ambiente. Cadastre SUPABASE_URL e SUPABASE_ANON_KEY.
            </p>
          ) : null}

          <form onSubmit={enviar} noValidate className="mt-8 flex flex-col gap-5">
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
          <p className="mt-6 text-xs text-texto-suave">Esqueceu a senha? Peça à diretoria para redefinir.</p>
        </div>
      </section>
    </main>
  );
}
