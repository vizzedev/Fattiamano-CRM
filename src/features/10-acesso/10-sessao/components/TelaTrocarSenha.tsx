/**
 * DMC:    FTT-10-10-00-410A
 * Título: Identidade e acesso › Sessão › Troca da senha provisória no primeiro acesso
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Botao, Campo, LogoAnimado } from '@/components/ui';
import { sair, trocarSenha } from '../api';
import type { Perfil } from '../schemas';

interface Erros {
  readonly senha?: string;
  readonly confirmacao?: string;
}

const texto = (v: FormDataEntryValue | null): string => (typeof v === 'string' ? v : '');

/** Regras simples e ditas por inteiro: 8+ caracteres, com letra e número. */
export function erroDaSenha(senha: string, confirmacao: string): Erros {
  if (senha.length < 8) return { senha: 'Use pelo menos 8 caracteres.' };
  if (!/[a-zA-Z]/.test(senha) || !/\d/.test(senha)) return { senha: 'Misture letras e números.' };
  if (senha !== confirmacao) return { confirmacao: 'As duas senhas não são iguais.' };
  return {};
}

export function TelaTrocarSenha({ perfil }: { readonly perfil: Perfil }) {
  const cliente = useQueryClient();
  const [erros, setErros] = useState<Erros>({});
  const troca = useMutation({
    mutationFn: trocarSenha,
    onSuccess: () => cliente.invalidateQueries({ queryKey: ['perfil-atual'] }),
  });

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const form = new FormData(evento.currentTarget);
    const senha = texto(form.get('senha'));
    const novos = erroDaSenha(senha, texto(form.get('confirmacao')));
    setErros(novos);
    if (novos.senha === undefined && novos.confirmacao === undefined) troca.mutate(senha);
  }

  return (
    <main className="flex altura-tela flex-col items-center justify-center overflow-y-auto bg-chumbo px-4 py-10">
      <LogoAnimado variante="branco" className="w-[min(18rem,70vw)]" />
      <section className="clay mt-8 w-full max-w-sm rounded-3xl p-7 text-texto">
        <h1 className="text-xl font-semibold">Crie a sua senha</h1>
        <p className="mt-1 text-sm text-texto-suave">
          Olá, {perfil.nome.split(' ')[0]}. Você entrou com a senha inicial que recebeu. Escolha uma senha só sua para continuar.
        </p>
        <form onSubmit={enviar} noValidate className="mt-6 flex flex-col gap-5">
          <Campo rotulo="Senha nova" name="senha" type="password" autoComplete="new-password" erro={erros.senha} />
          <Campo rotulo="Repita a senha nova" name="confirmacao" type="password" autoComplete="new-password" erro={erros.confirmacao} />
          {troca.error ? <p role="alert" className="rounded-lg bg-erro/10 p-3 text-sm text-erro">{troca.error.message}</p> : null}
          <Botao type="submit" disabled={troca.isPending} className="h-11">{troca.isPending ? 'Salvando…' : 'Salvar e entrar'}</Botao>
          <Botao type="button" variante="fantasma" onClick={() => void sair()}>Sair</Botao>
        </form>
      </section>
    </main>
  );
}
