/**
 * DMC:    FTT-10-30-00-430A
 * Título: Identidade e acesso › Usuários › Diretoria define a senha de alguém (digitada ou provisória)
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { Botao, Campo } from '@/components/ui';
import { pedidoSenhaSchema, type PedidoSenha, type Usuario } from '../api';

interface Props {
  readonly u: Usuario;
  readonly ocupado: boolean;
  readonly aoSalvar: (pedido: PedidoSenha) => void;
  readonly aoCancelar: () => void;
}

export function FormSenha({ u, ocupado, aoSalvar, aoCancelar }: Props) {
  const [erro, setErro] = useState<string | undefined>(undefined);
  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const f = new FormData(evento.currentTarget);
    const r = pedidoSenhaSchema.safeParse({ senha: f.get('senha'), exigirTroca: f.get('exigirTroca') === 'sim' });
    if (!r.success) { setErro(r.error.flatten().fieldErrors.senha?.[0] ?? 'Confira a senha.'); return; }
    setErro(undefined);
    aoSalvar(r.data);
  }
  return (
    <form onSubmit={enviar} noValidate className="clay-afundado flex w-full flex-col gap-3 rounded-2xl p-3">
      <div className="w-full max-w-sm">
        <Campo rotulo={`Nova senha de ${u.nome.split(' ')[0] ?? u.nome}`} name="senha" type="password" autoComplete="new-password" erro={erro} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="exigirTroca" value="sim" className="h-4 w-4 accent-primaria" />
        Pedir para a pessoa trocar no próximo acesso
      </label>
      <p className="text-xs text-texto-suave">A senha atual deixa de valer assim que você salvar.</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Botao type="button" variante="fantasma" onClick={aoCancelar}>Cancelar</Botao>
        <Botao type="button" variante="secundario" disabled={ocupado} onClick={() => aoSalvar({ exigirTroca: true })}>Gerar provisória</Botao>
        <Botao type="submit" disabled={ocupado}>Salvar senha</Botao>
      </div>
    </form>
  );
}
