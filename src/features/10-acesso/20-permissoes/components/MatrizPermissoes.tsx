/**
 * DMC:    FTT-10-20-00-400A
 * Título: Identidade e acesso › Permissões › Editor da matriz (perfil por perfil, recurso por recurso)
 * BREX:   FTT-00-00-00-022A
 *
 * Escolhe-se o perfil e, para cada tela ou ação, "Não vê", "Vê" ou "Edita". Cabe em qualquer largura:
 * nada de tabela larga, cada recurso é uma linha que quebra no celular.
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Painel } from '@/components/ui';
import { ROTULO_PAPEL } from '../../10-sessao/schemas';
import { carregarMatriz, salvarNivel, type MudancaNivel } from '../api';
import { niveisDe, PAPEIS_DA_MATRIZ, RECURSOS, recursoPermitido, ROTULO_NIVEL, type Acessos, type Nivel, type Recurso } from '../matriz';

type PapelMatriz = (typeof PAPEIS_DA_MATRIZ)[number];
const CHAVE = ['permissoes-matriz'];
const GRUPOS = [...new Set(RECURSOS.map((r) => r.grupo))];

const COR: Readonly<Record<Nivel, string>> = {
  nenhum: 'bg-borda text-texto',
  ver: 'bg-petroleo text-white',
  editar: 'clay-primario text-white',
};

interface PropsLinha {
  readonly recurso: Recurso;
  readonly papel: PapelMatriz;
  readonly nivel: Nivel;
  readonly aoMudar: (n: Nivel) => void;
}

function Seletor({ recurso, papel, nivel, aoMudar }: PropsLinha) {
  return (
    <div role="radiogroup" aria-label={recurso.rotulo} className="clay-afundado flex shrink-0 gap-1 rounded-full p-1">
      {niveisDe(recurso, papel).map((n) => (
        <button key={n} type="button" role="radio" aria-checked={nivel === n} onClick={() => aoMudar(n)}
          className={`rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap transition ${nivel === n ? COR[n] : 'text-texto-suave hover:text-texto'}`}>
          {ROTULO_NIVEL[n]}
        </button>
      ))}
    </div>
  );
}

/** Explicação curta da linha: quem pode receber o recurso e o que "editar" libera. */
function notaDoRecurso(recurso: Recurso, papel: PapelMatriz): string {
  if (!recursoPermitido(recurso.id, papel)) return `Só ${(recurso.papeis ?? []).map((p) => ROTULO_PAPEL[p].toLowerCase()).join(', ')} e diretoria.`;
  return recurso.soVer ? 'Só a diretoria edita.' : `Edita: ${recurso.editar.toLowerCase()}.`;
}

function LinhaRecurso({ recurso, papel, nivel, aoMudar }: PropsLinha) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5">
      <div className="min-w-0 flex-1 basis-48">
        <p className="text-sm font-medium">{recurso.rotulo}</p>
        <p className="text-xs text-texto-suave">{notaDoRecurso(recurso, papel)}</p>
      </div>
      <Seletor recurso={recurso} papel={papel} nivel={recursoPermitido(recurso.id, papel) ? nivel : 'nenhum'} aoMudar={aoMudar} />
    </li>
  );
}

function useMatriz() {
  const cliente = useQueryClient();
  const consulta = useQuery({ queryKey: CHAVE, queryFn: carregarMatriz });
  const salvar = useMutation({
    mutationFn: salvarNivel,
    onMutate: (m: MudancaNivel) => {
      const antes = cliente.getQueryData<ReadonlyMap<string, Acessos>>(CHAVE);
      if (antes) cliente.setQueryData(CHAVE, new Map(antes).set(m.papel, { ...(antes.get(m.papel) ?? {}), [m.recurso]: m.nivel }));
      return { antes };
    },
    onError: (_e, _m, ctx) => { if (ctx?.antes) cliente.setQueryData(CHAVE, ctx.antes); },
  });
  return { consulta, salvar };
}

export function MatrizPermissoes() {
  const [papel, setPapel] = useState<PapelMatriz>('vendedor');
  const { consulta, salvar } = useMatriz();
  const acessos = consulta.data?.get(papel) ?? {};
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p className="text-sm text-texto-suave">
        A diretoria sempre vê e edita tudo. Para os outros perfis, escolha o que cada um vê e edita. A mudança vale no próximo acesso da pessoa
        (ou quando ela recarregar a página), e o banco de dados também passa a seguir a regra.
      </p>
      <div className="clay-afundado flex max-w-full gap-1 self-start overflow-x-auto rounded-full p-1.5" role="tablist" aria-label="Perfil">
        {PAPEIS_DA_MATRIZ.map((p) => (
          <button key={p} type="button" role="tab" aria-selected={papel === p} onClick={() => setPapel(p)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium whitespace-nowrap ${papel === p ? 'clay-primario text-white' : 'text-texto-suave hover:text-texto'}`}>
            {ROTULO_PAPEL[p]}
          </button>
        ))}
      </div>
      {consulta.error ? <p role="alert" className="rounded-lg bg-erro/10 p-3 text-sm text-erro">{consulta.error.message}</p> : null}
      {salvar.error ? <p role="alert" className="rounded-lg bg-erro/10 p-3 text-sm text-erro">{salvar.error.message}</p> : null}
      <div className="grid min-w-0 gap-4 xl:grid-cols-2">
        {GRUPOS.map((g) => (
          <Painel key={g} titulo={g}>
            <ul className="divide-y divide-borda">
              {RECURSOS.filter((r) => r.grupo === g).map((r) => (
                <LinhaRecurso key={r.id} recurso={r} papel={papel} nivel={acessos[r.id] ?? 'nenhum'} aoMudar={(nivel) => salvar.mutate({ papel, recurso: r.id, nivel })} />
              ))}
            </ul>
          </Painel>
        ))}
      </div>
    </div>
  );
}
