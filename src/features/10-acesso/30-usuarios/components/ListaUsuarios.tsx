/**
 * DMC:    FTT-10-30-00-420A
 * Título: Identidade e acesso › Usuários › Lista da equipe com perfil, senha, cadastro da equipe e desativação
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Etiqueta } from '@/components/ui';
import { dataHora } from '@/lib/formato';
import { PAPEIS, ROTULO_PAPEL, type Papel } from '../../10-sessao/schemas';
import { TIPO_DO_PAPEL, type Alteracao, type CadastroEquipe, type Ligacao, type PedidoSenha, type Usuario } from '../api';
import { PapeisNaEquipe } from './FormCadastroEquipe';
import { FormSenha } from './FormSenha';

export interface AcoesUsuario {
  readonly alterar: (u: Usuario, mudanca: Alteracao) => void;
  readonly novaSenha: (u: Usuario, pedido: PedidoSenha) => void;
  readonly ligar: (u: Usuario, ligacoes: readonly Ligacao[]) => void;
  readonly equipe: readonly CadastroEquipe[];
  readonly ocupado: boolean;
}

type Confirmar = 'senha' | 'ativo' | null;

/** Avisa quando o perfil pede um papel na equipe e nenhum está marcado. */
function AvisoSemPapel({ u }: { readonly u: Usuario }) {
  if (u.cadastros.length > 0 || TIPO_DO_PAPEL[u.papel] === undefined || !u.ativo) return null;
  return <p className="mt-1 text-xs text-alerta">Falta marcar o papel desta pessoa na equipe.</p>;
}

function Etiquetas({ u, souEu }: { readonly u: Usuario; readonly souEu: boolean }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {souEu ? <Etiqueta tom="petroleo">Você</Etiqueta> : null}
      {u.ativo ? null : <Etiqueta tom="erro">Desativado</Etiqueta>}
      {u.ativo && u.trocar_senha ? <Etiqueta tom="alerta">Senha provisória</Etiqueta> : null}
    </span>
  );
}

function Confirmacao({ texto, aoSim, aoNao }: { readonly texto: string; readonly aoSim: () => void; readonly aoNao: () => void }) {
  return (
    <span className="flex w-full flex-wrap items-center justify-end gap-2 text-sm">
      <span className="text-texto-suave">{texto}</span>
      <button type="button" onClick={aoSim} className="rounded-full bg-erro/10 px-3 py-1 font-medium text-erro hover:bg-erro/20">Sim</button>
      <button type="button" onClick={aoNao} className="rounded-full px-3 py-1 text-texto-suave hover:text-texto">Cancelar</button>
    </span>
  );
}

const BOTAO = 'rounded-full px-3 py-1.5 text-sm font-medium text-texto-suave hover:bg-superficie/70 hover:text-texto disabled:opacity-45';

interface PropsAcoes {
  readonly u: Usuario;
  readonly souEu: boolean;
  readonly acoes: AcoesUsuario;
  readonly confirmar: Confirmar;
  readonly setConfirmar: (c: Confirmar) => void;
  readonly executar: () => void;
}

function AcoesLinha({ u, souEu, acoes, confirmar, setConfirmar, executar }: PropsAcoes) {
  return (
    <>
      {confirmar === 'senha' ? (
        <FormSenha u={u} ocupado={acoes.ocupado} aoSalvar={(pedido) => { acoes.novaSenha(u, pedido); setConfirmar(null); }} aoCancelar={() => setConfirmar(null)} />
      ) : null}
      {confirmar === 'ativo' ? (
        <Confirmacao texto={`${u.ativo ? 'Desativar' : 'Reativar'} o acesso de ${u.nome}?`} aoSim={executar} aoNao={() => setConfirmar(null)} />
      ) : null}
      {confirmar === null ? (
        <span className="flex flex-wrap gap-1">
          <button type="button" className={BOTAO} disabled={acoes.ocupado || !u.ativo} onClick={() => setConfirmar('senha')}>Alterar senha</button>
          {souEu ? null : <button type="button" className={BOTAO} disabled={acoes.ocupado} onClick={() => setConfirmar('ativo')}>{u.ativo ? 'Desativar' : 'Reativar'}</button>}
        </span>
      ) : null}
    </>
  );
}

function Linha({ u, souEu, acoes }: { readonly u: Usuario; readonly souEu: boolean; readonly acoes: AcoesUsuario }) {
  const [confirmar, setConfirmar] = useState<Confirmar>(null);
  const contato = [u.email, u.telefone, u.ultimo_acesso ? `último acesso ${dataHora(u.ultimo_acesso)}` : 'ainda não entrou'].filter(Boolean).join(' · ');
  const executar = () => {
    if (confirmar === 'ativo') acoes.alterar(u, { ativo: !u.ativo });
    setConfirmar(null);
  };
  return (
    <li className={`flex flex-wrap items-center gap-x-3 gap-y-2 py-3 ${u.ativo ? '' : 'opacity-60'}`}>
      <div className="min-w-0 flex-1 basis-56">
        <p className="flex flex-wrap items-center gap-2 font-medium">{u.nome} <Etiquetas u={u} souEu={souEu} /></p>
        <p className="text-xs break-words text-texto-suave">{contato}</p>
        <AvisoSemPapel u={u} />
      </div>
      <label className="sr-only" htmlFor={`papel-${u.id}`}>Perfil de {u.nome}</label>
      <select id={`papel-${u.id}`} value={u.papel} disabled={souEu || acoes.ocupado}
        onChange={(e) => { const p = PAPEIS.find((x) => x === e.currentTarget.value); if (p) acoes.alterar(u, { papel: p satisfies Papel }); }}
        className="h-9 max-w-full clay-campo rounded-xl px-3 text-sm disabled:opacity-60">
        {PAPEIS.map((p) => <option key={p} value={p}>{ROTULO_PAPEL[p]}</option>)}
      </select>
      <AcoesLinha u={u} souEu={souEu} acoes={acoes} confirmar={confirmar} setConfirmar={setConfirmar} executar={executar} />
      <div className="min-w-0 basis-full">
        <PapeisNaEquipe u={u} ocupado={acoes.ocupado} aoMudar={(l) => acoes.ligar(u, l)} />
      </div>
    </li>
  );
}

export function ListaUsuarios({ usuarios, meuId, acoes }: { readonly usuarios: readonly Usuario[]; readonly meuId: string; readonly acoes: AcoesUsuario }) {
  if (usuarios.length === 0) return <p className="text-sm text-texto-suave">Ninguém encontrado.</p>;
  return (
    <ul className="divide-y divide-borda">
      {usuarios.map((u) => <Linha key={u.id} u={u} souEu={u.id === meuId} acoes={acoes} />)}
    </ul>
  );
}
