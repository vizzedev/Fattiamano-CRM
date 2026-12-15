/**
 * DMC:    FTT-10-30-00-440A
 * Título: Identidade e acesso › Usuários › Diretoria liga o login ao cadastro da equipe (vendedor ou projetista)
 * BREX:   FTT-00-00-00-022A
 *
 * Um cadastro por tipo: a mesma pessoa pode ser, por exemplo, gerente comercial e vendedora ao mesmo tempo.
 */
import { useState } from 'react';
import { Botao } from '@/components/ui';
import { ROTULO_EQUIPE, TIPO_DO_PAPEL, TIPOS_EQUIPE, type CadastroEquipe, type Escolha, type Ligacao, type TipoEquipe, type Usuario } from '../api';

interface Props {
  readonly u: Usuario;
  readonly equipe: readonly CadastroEquipe[];
  readonly ocupado: boolean;
  readonly aoSalvar: (ligacoes: readonly Ligacao[]) => void;
  readonly aoCancelar: () => void;
}

/** O tipo do perfil vem primeiro; depois os que a pessoa já ocupa; por fim os demais. */
function tiposEmOrdem(u: Usuario): readonly TipoEquipe[] {
  const preferido = TIPO_DO_PAPEL[u.papel];
  const peso = (t: TipoEquipe) => (t === preferido ? 2 : 0) + (u.cadastros.some((c) => c.tipo === t) ? 1 : 0);
  return [...TIPOS_EQUIPE].sort((a, b) => peso(b) - peso(a));
}

function atualDe(u: Usuario, tipo: TipoEquipe): string {
  return u.cadastros.find((c) => c.tipo === tipo)?.id ?? '';
}

interface PropsLinha {
  readonly u: Usuario;
  readonly tipo: TipoEquipe;
  readonly equipe: readonly CadastroEquipe[];
  readonly valor: Escolha;
  readonly mudar: (e: Escolha) => void;
}

function LinhaTipo({ u, tipo, equipe, valor, mudar }: PropsLinha) {
  const disponiveis = equipe.filter((c) => c.tipo === tipo && (c.perfil_id === u.id || (c.perfil_id === null && c.ativo)));
  const temAtual = atualDe(u, tipo) !== '';
  return (
    <label className="flex w-full min-w-0 flex-col gap-1 text-sm font-medium sm:grid sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-center sm:gap-3">
      <span>{ROTULO_EQUIPE[tipo]}</span>
      <select value={valor} onChange={(e) => mudar(e.currentTarget.value)} className="h-11 w-full min-w-0 clay-campo rounded-xl px-3 font-normal">
        <option value="">Não é {ROTULO_EQUIPE[tipo].toLowerCase()}</option>
        {temAtual ? null : <option value="auto">Ligar: acha pelo e-mail ou nome, ou cria um cadastro novo</option>}
        {disponiveis.map((c) => <option key={c.id} value={c.id}>{c.nome}{c.email ? ` · ${c.email}` : ''}</option>)}
      </select>
    </label>
  );
}

export function FormCadastroEquipe({ u, equipe, ocupado, aoSalvar, aoCancelar }: Props) {
  const tipos = tiposEmOrdem(u);
  const [escolhas, setEscolhas] = useState<Readonly<Partial<Record<TipoEquipe, Escolha>>>>({});
  const valor = (t: TipoEquipe): Escolha => escolhas[t] ?? atualDe(u, t);
  const mudancas: readonly Ligacao[] = tipos.filter((t) => valor(t) !== atualDe(u, t)).map((t) => ({ tipo: t, escolha: valor(t) }));
  return (
    <div className="clay-afundado flex w-full flex-col gap-3 rounded-2xl p-3">
      <p className="text-sm font-medium">Cadastro na equipe de {u.nome.split(' ')[0] ?? u.nome}</p>
      <div className="flex w-full max-w-xl min-w-0 flex-col gap-2">
        {tipos.map((t) => (
          <LinhaTipo key={t} u={u} tipo={t} equipe={equipe} valor={valor(t)} mudar={(e) => setEscolhas((a) => ({ ...a, [t]: e }))} />
        ))}
      </div>
      <p className="text-xs text-texto-suave">
        A mesma pessoa pode ter mais de um papel, como gerente comercial e vendedora: escolha um cadastro em cada linha.
        Vendedor(a) ligado ao login aparece como vendedor nos negócios; projetista vê a própria fila. Quem não aparece na lista já está ligado a outro login.
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <Botao type="button" variante="fantasma" onClick={aoCancelar}>Cancelar</Botao>
        <Botao type="button" disabled={ocupado || mudancas.length === 0} onClick={() => aoSalvar(mudancas)}>Salvar</Botao>
      </div>
    </div>
  );
}
