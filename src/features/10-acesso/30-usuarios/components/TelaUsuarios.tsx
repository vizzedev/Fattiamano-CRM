/**
 * DMC:    FTT-10-30-00-400A
 * Título: Identidade e acesso › Usuários › Tela "Usuários e acessos" (só diretoria)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { Botao, Painel } from '@/components/ui';
import type { Perfil } from '../../10-sessao/schemas';
import { MatrizPermissoes } from '../../20-permissoes/components/MatrizPermissoes';
import { alterarUsuario, criarUsuario, definirSenha, ligarCadastro, listarEquipe, listarUsuarios, type Alteracao, type NovoUsuario, type PedidoSenha, type Usuario } from '../api';
import { CartaoSenha, FormNovoUsuario, type SenhaGerada } from './FormNovoUsuario';
import { ListaUsuarios, type AcoesUsuario } from './ListaUsuarios';

type Aba = 'equipe' | 'permissoes';
const CHAVE = ['usuarios'];
const CHAVE_EQUIPE = ['usuarios', 'equipe'];

function useEquipe(aoGerar: (s: SenhaGerada) => void) {
  const cliente = useQueryClient();
  const recarregar = () => cliente.invalidateQueries({ queryKey: CHAVE });
  const lista = useQuery({ queryKey: CHAVE, queryFn: listarUsuarios, retry: false });
  const equipe = useQuery({ queryKey: CHAVE_EQUIPE, queryFn: listarEquipe, retry: false });
  const criar = useMutation({
    mutationFn: criarUsuario,
    onSuccess: (r, novo: NovoUsuario) => { aoGerar({ nome: novo.nome, email: novo.email, senha: r.senha, aviso: r.aviso }); void recarregar(); },
  });
  const alterar = useMutation({
    mutationFn: ({ u, mudanca }: { readonly u: Usuario; readonly mudanca: Alteracao }) => alterarUsuario(u.id, mudanca),
    onSettled: recarregar,
  });
  const senha = useMutation({
    mutationFn: async ({ u, pedido }: { readonly u: Usuario; readonly pedido: PedidoSenha }) => ({ u, senha: await definirSenha(u.id, pedido) }),
    onSuccess: ({ u, senha: s }) => { aoGerar({ nome: u.nome, email: u.email, senha: s, aviso: '' }); void recarregar(); },
  });
  const ligar = useMutation({
    mutationFn: ({ u, profissionalId }: { readonly u: Usuario; readonly profissionalId: string | null }) => ligarCadastro(u.id, profissionalId),
    onSettled: recarregar,
  });
  return { lista, equipe, criar, alterar, senha, ligar };
}

function filtrar(usuarios: readonly Usuario[], busca: string): readonly Usuario[] {
  const b = busca.trim().toLowerCase();
  const achados = b === '' ? usuarios : usuarios.filter((u) => `${u.nome} ${u.email}`.toLowerCase().includes(b));
  return [...achados].sort((a, c) => Number(c.ativo) - Number(a.ativo) || a.nome.localeCompare(c.nome));
}

function Equipe({ perfil }: { readonly perfil: Perfil }) {
  const [novo, setNovo] = useState(false);
  const [busca, setBusca] = useState('');
  const [gerada, setGerada] = useState<SenhaGerada | null>(null);
  const equipe = useEquipe((s) => { setGerada(s); setNovo(false); });
  const { criar } = equipe;
  const cadastros = equipe.equipe.data ?? [];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {gerada ? <CartaoSenha gerada={gerada} aoFechar={() => setGerada(null)} /> : null}
      <header className="flex flex-wrap items-center gap-3">
        <label className="clay-campo flex h-10 min-w-0 flex-1 basis-56 items-center gap-2 rounded-full px-4 sm:max-w-xs">
          <Search size={16} aria-hidden className="shrink-0 text-texto-suave" />
          <span className="sr-only">Buscar pessoa</span>
          <input value={busca} onChange={(e) => setBusca(e.currentTarget.value)} placeholder="Buscar por nome ou e-mail" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
        </label>
        {novo ? null : <Botao className="ml-auto" onClick={() => { criar.reset(); setNovo(true); }}><Plus size={16} aria-hidden /> Novo login</Botao>}
      </header>
      {novo ? (
        <Painel titulo="Novo login">
          <FormNovoUsuario equipe={cadastros} enviando={criar.isPending} erro={criar.error?.message} aoCriar={(n) => criar.mutate(n)} aoCancelar={() => setNovo(false)} />
        </Painel>
      ) : null}
      <PainelEquipe equipe={equipe} busca={busca} meuId={perfil.id} />
    </div>
  );
}

function acoesDa({ alterar, senha, ligar, equipe }: ReturnType<typeof useEquipe>): AcoesUsuario {
  return {
    ocupado: alterar.isPending || senha.isPending || ligar.isPending, equipe: equipe.data ?? [],
    alterar: (u, mudanca) => alterar.mutate({ u, mudanca }),
    novaSenha: (u, pedido) => senha.mutate({ u, pedido }),
    ligar: (u, profissionalId) => ligar.mutate({ u, profissionalId }),
  };
}

function PainelEquipe({ equipe, busca, meuId }: { readonly equipe: ReturnType<typeof useEquipe>; readonly busca: string; readonly meuId: string }) {
  const { lista, alterar, senha, ligar } = equipe;
  const erroAcao = alterar.error ?? senha.error ?? ligar.error;
  const acoes = acoesDa(equipe);
  return (
    <>
      {erroAcao ? <p role="alert" className="rounded-lg bg-erro/10 p-3 text-sm text-erro">{erroAcao.message}</p> : null}
      {alterar.data ? <p role="status" className="rounded-lg bg-alerta/10 p-3 text-sm text-alerta">{alterar.data}</p> : null}
      <Painel titulo={lista.data ? `Equipe (${lista.data.filter((u) => u.ativo).length} ativos)` : 'Equipe'}>
        {lista.isPending ? <p className="text-sm text-texto-suave">Carregando…</p> : null}
        {lista.error ? <p role="alert" className="text-sm text-erro">{lista.error.message}</p> : null}
        {lista.data ? (
          <ListaUsuarios usuarios={filtrar(lista.data, busca)} meuId={meuId} acoes={acoes} />
        ) : null}
      </Painel>
    </>
  );
}

export function TelaUsuarios({ perfil }: { readonly perfil: Perfil }) {
  const [aba, setAba] = useState<Aba>('equipe');
  if (perfil.papel !== 'diretoria') return <p className="text-texto-suave">Só a diretoria cria logins e ajusta os acessos.</p>;
  return (
    <section className="flex w-full min-w-0 flex-col gap-4">
      <h1 className="sr-only">Usuários e acessos</h1>
      <div className="clay-afundado flex max-w-full gap-1 self-start overflow-x-auto rounded-full p-1.5" role="tablist">
        {([['equipe', 'Equipe e logins'], ['permissoes', 'Permissões por perfil']] as const).map(([id, rotulo]) => (
          <button key={id} type="button" role="tab" aria-selected={aba === id} onClick={() => setAba(id)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium whitespace-nowrap ${aba === id ? 'clay-primario text-white' : 'text-texto-suave hover:text-texto'}`}>
            {rotulo}
          </button>
        ))}
      </div>
      {aba === 'equipe' ? <Equipe perfil={perfil} /> : <MatrizPermissoes />}
    </section>
  );
}
