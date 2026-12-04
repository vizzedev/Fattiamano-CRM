/**
 * DMC:    FTT-10-30-00-440A
 * Título: Identidade e acesso › Usuários › Diretoria liga o login ao cadastro da equipe (vendedor ou projetista)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Botao } from '@/components/ui';
import { ROTULO_EQUIPE, TIPO_DO_PAPEL, TIPOS_EQUIPE, type CadastroEquipe, type Usuario } from '../api';

interface Props {
  readonly u: Usuario;
  readonly equipe: readonly CadastroEquipe[];
  readonly ocupado: boolean;
  readonly aoSalvar: (profissionalId: string | null) => void;
  readonly aoCancelar: () => void;
}

/** Só cadastros livres ou já deste login; o tipo do perfil vem primeiro. */
function opcoes(u: Usuario, equipe: readonly CadastroEquipe[]) {
  const preferido = TIPO_DO_PAPEL[u.papel];
  const tipos = [...TIPOS_EQUIPE].sort((a, b) => Number(b === preferido) - Number(a === preferido));
  const disponiveis = equipe.filter((c) => c.perfil_id === null || c.perfil_id === u.id);
  return tipos.map((tipo) => ({ tipo, cadastros: disponiveis.filter((c) => c.tipo === tipo) })).filter((g) => g.cadastros.length > 0);
}

export function FormCadastroEquipe({ u, equipe, ocupado, aoSalvar, aoCancelar }: Props) {
  const [escolhido, setEscolhido] = useState(u.cadastros[0]?.id ?? '');
  const grupos = opcoes(u, equipe);
  return (
    <div className="clay-afundado flex w-full flex-col gap-3 rounded-2xl p-3">
      <label className="flex w-full max-w-md min-w-0 flex-col gap-1.5 text-sm font-medium">
        Cadastro na equipe de {u.nome.split(' ')[0] ?? u.nome}
        <select value={escolhido} onChange={(e) => setEscolhido(e.currentTarget.value)} className="h-11 w-full min-w-0 clay-campo rounded-xl px-3 font-normal">
          <option value="">Sem cadastro na equipe</option>
          {grupos.map((g) => (
            <optgroup key={g.tipo} label={ROTULO_EQUIPE[g.tipo]}>
              {g.cadastros.map((c) => <option key={c.id} value={c.id}>{c.nome}{c.email ? ` · ${c.email}` : ''}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      <p className="text-xs text-texto-suave">Vendedor(a) ligado ao login vê os próprios negócios; projetista vê a própria fila. Quem não aparece na lista já está ligado a outro login.</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Botao type="button" variante="fantasma" onClick={aoCancelar}>Cancelar</Botao>
        <Botao type="button" disabled={ocupado || escolhido === (u.cadastros[0]?.id ?? '')} onClick={() => aoSalvar(escolhido === '' ? null : escolhido)}>Salvar</Botao>
      </div>
    </div>
  );
}
