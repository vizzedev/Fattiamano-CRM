/**
 * DMC:    FTT-30-20-60-400A
 * Título: Comercial › Negócio › Equipe do negócio: convidar vendedores e projetistas, entrar e sair
 * BREX:   FTT-00-00-00-022A
 *
 * Pedido de 15/12: a gerência comercial e a diretoria convidam a equipe para um negócio. O convidado recebe o
 * aviso no sino, vê o negócio e, ao clicar em "Entrar no negócio", passa a alterá-lo conforme as permissões
 * do perfil dele; a gerência é avisada de quem entrou e como. Comissão do convidado: decisão futura.
 */
import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserPlus, X } from 'lucide-react';
import { Botao, Painel } from '@/components/ui';
import type { Perfil } from '@/features/10-acesso';
import type { Negocio } from '../../00-base/schemas';
import { aceitar, carregarConvidaveis, carregarEquipe, convidar, FUNCOES, remover, ROTULO_FUNCAO, type Funcao, type Participante, type PessoaConvidavel } from '../../00-base/equipe';

const SELECT = 'h-9 min-w-0 clay-campo rounded-xl px-2 text-sm';
const ehGestao = (perfil: Perfil): boolean => perfil.papel === 'diretoria' || perfil.papel === 'gerente_comercial';

function useEquipe(negocioId: string, perfilId: string) {
  const cliente = useQueryClient();
  const chave = ['equipe-negocio', negocioId];
  const equipe = useQuery({ queryKey: chave, queryFn: () => carregarEquipe(negocioId) });
  const depois = () => {
    void cliente.invalidateQueries({ queryKey: chave });
    void cliente.invalidateQueries({ queryKey: ['minhas-participacoes', perfilId] });
  };
  const convite = useMutation({ mutationFn: convidar, onSuccess: depois });
  const entrada = useMutation({ mutationFn: () => aceitar(negocioId, perfilId), onSuccess: depois });
  const saida = useMutation({ mutationFn: (alvo: string) => remover(negocioId, alvo), onSuccess: depois });
  return { lista: equipe.data ?? [], convite, entrada, saida };
}

function Membro({ p, tirar }: { readonly p: Participante; readonly tirar: (() => void) | null }) {
  return (
    <li className="flex min-w-0 items-center gap-2 rounded-full bg-fundo py-1 pr-1.5 pl-3 text-sm">
      <span className="min-w-0 truncate"><strong className="font-medium">{p.nome}</strong> · {ROTULO_FUNCAO[p.funcao]}</span>
      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${p.aceito ? 'bg-sucesso/15 text-sucesso' : 'bg-alerta/15 text-alerta'}`}>{p.aceito ? 'Entrou' : 'Convidado'}</span>
      {tirar ? <button type="button" onClick={tirar} aria-label={`Tirar ${p.nome} do negócio`} className="shrink-0 rounded-full p-1 text-texto-suave hover:bg-erro/10 hover:text-erro"><X size={13} aria-hidden /></button> : null}
    </li>
  );
}

interface PropsConvite {
  readonly pessoas: readonly PessoaConvidavel[];
  readonly enviar: (pessoa: PessoaConvidavel, funcao: Funcao) => void;
  readonly enviando: boolean;
}

function FormConvite({ pessoas, enviar, enviando }: PropsConvite) {
  const [pessoaId, setPessoaId] = useState('');
  const [funcao, setFuncao] = useState<Funcao | ''>('');
  const pessoa = pessoas.find((p) => p.id === pessoaId);
  const escolhida = funcao || pessoa?.papel || 'vendedor';
  function enviarForm(e: FormEvent) {
    e.preventDefault();
    if (!pessoa) return;
    enviar(pessoa, escolhida);
    setPessoaId(''); setFuncao('');
  }
  return (
    <form onSubmit={enviarForm} className="mt-3 flex flex-wrap items-center gap-2">
      <select aria-label="Pessoa da equipe" value={pessoaId} onChange={(e) => setPessoaId(e.currentTarget.value)} className={`${SELECT} flex-1 basis-40`}>
        <option value="">Convidar alguém da equipe…</option>
        {pessoas.map((p) => <option key={p.id} value={p.id}>{p.nome} ({ROTULO_FUNCAO[p.papel]})</option>)}
      </select>
      <select aria-label="Como participa" value={escolhida} onChange={(e) => { const f = FUNCOES.find((x) => x === e.currentTarget.value); if (f) setFuncao(f); }} className={SELECT}>
        {FUNCOES.map((f) => <option key={f} value={f}>{ROTULO_FUNCAO[f]}</option>)}
      </select>
      <Botao type="submit" className="h-9" disabled={!pessoa || enviando}><UserPlus size={15} aria-hidden /> Convidar</Botao>
    </form>
  );
}

function ConvitePendente({ p, entrar, entrando }: { readonly p: Participante; readonly entrar: () => void; readonly entrando: boolean }) {
  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-primaria-suave p-3 text-sm">
      <span>{p.convidadoPor || 'A gerência'} convidou você para este negócio como <strong>{ROTULO_FUNCAO[p.funcao].toLowerCase()}</strong>. Ao entrar, você passa a poder alterá-lo e a gerência é avisada.</span>
      <Botao className="h-9" disabled={entrando} onClick={entrar}>Entrar no negócio</Botao>
    </div>
  );
}

/** Convite em aberto para a pessoa logada: vai no alto da página, fora do modo "só ver". */
export function ConviteNoNegocio({ negocio, perfil }: { readonly negocio: Negocio; readonly perfil: Perfil }) {
  const { lista, entrada } = useEquipe(negocio.id, perfil.id);
  const meu = lista.find((p) => p.perfilId === perfil.id && !p.aceito);
  if (!meu) return null;
  return (
    <>
      <ConvitePendente p={meu} entrar={() => entrada.mutate()} entrando={entrada.isPending} />
      {entrada.error ? <p role="alert" className="text-xs text-erro">{entrada.error.message}</p> : null}
    </>
  );
}

/** Painel da equipe convidada (a gestão convida e tira; os outros só veem). */
export function EquipeDoNegocio({ negocio, perfil }: { readonly negocio: Negocio; readonly perfil: Perfil }) {
  const { lista, convite, saida } = useEquipe(negocio.id, perfil.id);
  const gestao = ehGestao(perfil);
  const pessoas = useQuery({ queryKey: ['equipe-convidavel'], queryFn: carregarConvidaveis, enabled: gestao });
  const erro = [convite.error, saida.error].find((e) => e instanceof Error);
  if (!gestao && lista.length === 0) return null;
  const livres = (pessoas.data ?? []).filter((p) => !lista.some((x) => x.perfilId === p.id));
  return (
      <Painel titulo="Equipe do negócio">
        {lista.length === 0 ? <p className="text-sm text-texto-suave">Ninguém convidado. Convide vendedores ou projetistas para ajudar neste negócio; quem entrar altera conforme as permissões do perfil.</p> : (
          <ul className="flex flex-wrap gap-2">{lista.map((p) => <Membro key={p.perfilId} p={p} tirar={gestao ? () => saida.mutate(p.perfilId) : null} />)}</ul>
        )}
        {gestao ? <FormConvite pessoas={livres} enviando={convite.isPending} enviar={(p, funcao) => convite.mutate({ negocioId: negocio.id, perfilId: p.id, funcao, nome: p.nome, autor: perfil.nome })} /> : null}
        {erro ? <p role="alert" className="mt-2 text-xs text-erro">{erro.message}</p> : null}
      </Painel>
  );
}
