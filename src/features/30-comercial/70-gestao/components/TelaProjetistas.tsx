/**
 * DMC:    FTT-30-70-40-400A
 * Título: Comercial › Gestão › O que cada projetista tem em mãos
 * BREX:   FTT-00-00-00-022A
 */
import { Link } from 'react-router-dom';
import { Etiqueta, Painel } from '@/components/ui';
import { dataRelativa } from '@/lib/formato';
import { ROTULO_ETAPA, type Etapa } from '../../00-base/schemas';
import { clienteDe, useComercial } from '../../00-base/store';

/** Etapas em que o negócio está nas mãos da projetista. */
const TAREFA: Partial<Readonly<Record<Etapa, string>>> = {
  briefing: 'Briefing',
  projeto: 'Projeto em desenvolvimento',
  apresentacao: 'Apresentação',
  ajustes: 'Ajustes de projeto',
};

export function TelaProjetistas() {
  const { negocios, clientes, profissionais } = useComercial();
  const abertos = negocios.filter((n) => n.situacao === 'aberto' && TAREFA[n.etapa] !== undefined);
  const nomes = [...new Set([...profissionais.filter((p) => p.tipo === 'projetista' && p.ativo).map((p) => p.nome), ...abertos.map((n) => n.projetista || 'Sem projetista')])];
  return (
    <section className="flex w-full min-w-0 flex-col gap-4">
      <h1 className="sr-only">Projetistas</h1>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {nomes.map((nome) => {
          const tarefas = abertos.filter((n) => (n.projetista || 'Sem projetista') === nome);
          return (
            <Painel key={nome} titulo={`${nome} · ${tarefas.length}`}>
              {tarefas.length === 0 ? <p className="text-sm text-texto-suave">Livre.</p> : null}
              <ul className="flex flex-col gap-2">
                {tarefas.map((n) => (
                  <li key={n.id}>
                    <Link to={`/comercial/negocios/${n.id}`} className="block rounded-2xl border border-borda/70 p-2.5 hover:border-primaria">
                      <p className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-sm font-medium"><span className="min-w-0 break-words">{clienteDe(clientes, n.clienteId)?.nome ?? n.titulo}</span><Etiqueta tom="petroleo">{TAREFA[n.etapa]}</Etiqueta></p>
                      <p className="text-xs text-texto-suave">{ROTULO_ETAPA[n.etapa]}{n.etapa === 'projeto' && n.prazoProjeto ? ` · entrega ${dataRelativa(n.prazoProjeto)}` : ''}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </Painel>
          );
        })}
      </div>
    </section>
  );
}
