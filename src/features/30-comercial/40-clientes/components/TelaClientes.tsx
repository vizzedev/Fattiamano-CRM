/**
 * DMC:    FTT-30-40-00-400A
 * Título: Comercial › Clientes › Lista de clientes
 * BREX:   FTT-00-00-00-022A
 */
import { useDeferredValue, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { agruparPor } from '@/lib/dados';
import { usePaginacaoLocal } from '@/lib/usePaginacao';
import { Etiqueta, MostrarMais } from '@/components/ui';
import { pode, type Perfil } from '@/features/10-acesso';
import { ROTULO_ETAPA, ROTULO_ORIGEM, type Cliente } from '../../00-base/schemas';
import { useComercial } from '../../00-base/store';

const normal = (s: string): string => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const digitos = (s: string): string => s.replace(/\D/g, '');

/** Acha por nome, telefone ou documento, com ou sem pontuação ("52998224725" acha "529.982.247-25"). */
function combina(c: Cliente, busca: string): boolean {
  if (busca.trim() === '') return true;
  if (normal(`${c.nome} ${c.telefone} ${c.documento}`).includes(normal(busca.trim()))) return true;
  const d = digitos(busca);
  return d.length >= 3 && digitos(`${c.telefone} ${c.documento}`).includes(d);
}

const SITUACAO = { ganho: 'Ganho', perdido: 'Perdido' } as const;

export function TelaClientes({ perfil }: { readonly perfil: Perfil }) {
  const { clientes, negocios } = useComercial();
  const [busca, setBusca] = useState('');
  const termo = useDeferredValue(busca);
  const lista = useMemo(() => clientes.filter((c) => combina(c, termo)), [clientes, termo]);
  const porCliente = useMemo(() => agruparPor(negocios, (n) => n.clienteId), [negocios]);
  const { visiveis, restantes, mostrarMais } = usePaginacaoLocal(lista, 40, termo);
  return (
    <section className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-texto-suave">{clientes.length} {clientes.length === 1 ? 'cliente' : 'clientes'}</p>
        {pode(perfil, 'funil', true) ? <Link to="/comercial/novo-lead" className="clay-primario inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium text-white hover:brightness-105"><Plus size={16} aria-hidden /> Novo lead</Link> : null}
      </div>
      <label className="relative">
        <Search size={16} aria-hidden className="absolute top-1/2 left-3 -translate-y-1/2 text-texto-suave" />
        <input value={busca} onChange={(e) => setBusca(e.currentTarget.value)} placeholder="Buscar por nome, telefone ou CPF/CNPJ" aria-label="Buscar cliente" className="h-10 w-full clay-campo rounded-xl pr-3 pl-9 text-sm" />
      </label>
      <ul className="cascata divide-y divide-borda clay rounded-3xl">
        {visiveis.map((c) => (
          <li key={c.id}>
            <Link to={`/comercial/clientes/${c.id}`} className="flex flex-wrap items-center gap-3 px-4 py-3 hover:bg-fundo">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{c.nome}</p>
                <p className="text-xs text-texto-suave">{c.telefone} · {ROTULO_ORIGEM[c.origem]}</p>
              </div>
              <span className="flex flex-wrap gap-1">
                {(porCliente.get(c.id) ?? []).map((n) => (
                  <Etiqueta key={n.id} tom={n.tipo === 'planejados' ? 'primaria' : 'petroleo'}>{n.tipo === 'planejados' ? 'Planejados' : 'Soltos'}: {n.situacao === 'aberto' ? ROTULO_ETAPA[n.etapa] : SITUACAO[n.situacao]}</Etiqueta>
                ))}
              </span>
            </Link>
          </li>
        ))}
        {lista.length === 0 ? <li className="px-4 py-6 text-sm text-texto-suave">Nenhum cliente encontrado.</li> : null}
      </ul>
      <MostrarMais restantes={restantes} mostrarMais={mostrarMais} />
    </section>
  );
}
