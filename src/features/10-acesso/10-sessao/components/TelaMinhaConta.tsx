/**
 * DMC:    FTT-10-10-00-420A
 * Título: Identidade e acesso › Sessão › Minha conta (dados do login e troca da própria senha)
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { Botao, Campo, Painel } from '@/components/ui';
import { emailAtual, trocarMinhaSenha } from '../api';
import { ROTULO_PAPEL, type Perfil } from '../schemas';
import { erroDaSenha } from './TelaTrocarSenha';

interface Erros {
  readonly atual?: string;
  readonly senha?: string;
  readonly confirmacao?: string;
}

const texto = (v: FormDataEntryValue | null): string => (typeof v === 'string' ? v : '');

function TrocarSenha() {
  const [erros, setErros] = useState<Erros>({});
  const troca = useMutation({ mutationFn: ({ atual, nova }: { readonly atual: string; readonly nova: string }) => trocarMinhaSenha(atual, nova) });
  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const f = new FormData(formulario);
    const atual = texto(f.get('atual'));
    const nova = texto(f.get('senha'));
    const novos: Erros = atual === '' ? { atual: 'Digite a senha que você usa hoje.' } : erroDaSenha(nova, texto(f.get('confirmacao')));
    setErros(novos);
    if (Object.keys(novos).length > 0) return;
    troca.mutate({ atual, nova }, { onSuccess: () => formulario.reset() });
  }
  return (
    <Painel titulo="Trocar minha senha">
      <form onSubmit={enviar} noValidate className="flex max-w-sm flex-col gap-4">
        <Campo rotulo="Senha atual" name="atual" type="password" autoComplete="current-password" erro={erros.atual} />
        <Campo rotulo="Senha nova" name="senha" type="password" autoComplete="new-password" erro={erros.senha} />
        <Campo rotulo="Repita a senha nova" name="confirmacao" type="password" autoComplete="new-password" erro={erros.confirmacao} />
        <p className="text-xs text-texto-suave">Pelo menos 8 caracteres, misturando letras e números.</p>
        {troca.error ? <p role="alert" className="rounded-lg bg-erro/10 p-3 text-sm text-erro">{troca.error.message}</p> : null}
        {troca.isSuccess ? <p role="status" className="flex items-center gap-2 rounded-lg bg-sucesso/10 p-3 text-sm text-sucesso"><CheckCircle2 size={16} aria-hidden /> Senha trocada. Use a nova no próximo login.</p> : null}
        <Botao type="submit" disabled={troca.isPending} className="self-start">{troca.isPending ? 'Salvando…' : 'Salvar senha nova'}</Botao>
      </form>
    </Painel>
  );
}

export function TelaMinhaConta({ perfil }: { readonly perfil: Perfil }) {
  const email = useQuery({ queryKey: ['email-atual'], queryFn: emailAtual });
  const dados = [['Nome', perfil.nome], ['Perfil', ROTULO_PAPEL[perfil.papel]], ['Login (e-mail)', email.data ?? '…']];
  return (
    <section className="mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-4">
      <h1 className="sr-only">Minha conta</h1>
      <Painel titulo="Meus dados">
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
          {dados.map(([k, v]) => <div key={k} className="contents"><dt className="text-texto-suave">{k}</dt><dd className="font-medium break-words">{v}</dd></div>)}
        </dl>
        <p className="mt-3 text-xs text-texto-suave">Nome, perfil e e-mail quem muda é a diretoria.</p>
      </Painel>
      <TrocarSenha />
    </section>
  );
}
