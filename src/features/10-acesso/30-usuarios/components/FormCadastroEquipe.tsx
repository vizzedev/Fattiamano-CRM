/**
 * DMC:    FTT-10-30-00-440A
 * Título: Identidade e acesso › Usuários › Papéis da pessoa na equipe (vendedor, projetista, gerentes), marcados na linha do login
 * BREX:   FTT-00-00-00-022A
 *
 * Papéis na equipe como botões de marcar na linha da pessoa: um clique liga ou tira.
 * A mesma pessoa pode ter vários (ex.: gerente comercial e vendedora). Ao ligar, o servidor
 * acha o cadastro livre pelo e-mail ou nome, ou cria um com o nome do login.
 */
import { Check, Plus } from 'lucide-react';
import { ROTULO_EQUIPE, TIPOS_EQUIPE, type Ligacao, type TipoEquipe, type Usuario } from '../api';

interface Props {
  readonly u: Usuario;
  readonly ocupado: boolean;
  readonly aoMudar: (ligacoes: readonly Ligacao[]) => void;
}

const BASE = 'inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium transition-colors disabled:opacity-50';

export function PapeisNaEquipe({ u, ocupado, aoMudar }: Props) {
  const nomeDe = (t: TipoEquipe) => u.cadastros.find((c) => c.tipo === t)?.nome;
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1.5" role="group" aria-label={`Papéis de ${u.nome} na equipe`}>
      <span className="text-xs text-texto-suave">Na equipe:</span>
      {TIPOS_EQUIPE.map((t) => {
        const nome = nomeDe(t);
        const ligado = nome !== undefined;
        return (
          <button key={t} type="button" aria-pressed={ligado} disabled={ocupado || !u.ativo}
            title={ligado ? `Ligado ao cadastro ${nome}. Clique para tirar este papel.` : 'Clique para marcar este papel.'}
            onClick={() => aoMudar([{ tipo: t, escolha: ligado ? '' : 'auto' }])}
            className={`${BASE} ${ligado ? 'bg-petroleo text-white hover:bg-petroleo/85' : 'clay-campo text-texto-suave hover:text-texto'}`}>
            {ligado ? <Check size={13} aria-hidden /> : <Plus size={13} aria-hidden />}
            {ROTULO_EQUIPE[t]}
          </button>
        );
      })}
    </div>
  );
}
