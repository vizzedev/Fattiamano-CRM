/**
 * DMC:    FTT-30-40-00-400A
 * Título: Comercial › Clientes › Lista de clientes
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Etiqueta } from '@/components/ui';
import { ROTULO_ETAPA, ROTULO_ORIGEM } from '../../00-base/schemas';
import { useComercial } from '../../00-base/store';

const normal = (s: string): string => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export function TelaClientes() {
  const { clientes, negocios } = useComercial();
  const [busca, setBusca] = useState('');
  const termo = normal(busca);
  const lista = clientes.filter((c) => termo === '' || normal(`${c.nome} ${c.telefone} ${c.documento}`).includes(termo));
  return (
    <section className="mx-auto flex max-w-5xl flex-col gap-4">
      <h1 className="text-2xl font-semibold">Clientes</h1>
      <label className="relative">
        <Search size={16} aria-hidden className="absolute top-1/2 left-3 -translate-y-1/2 text-texto-suave" />
        <input value={busca} onChange={(e) => setBusca(e.currentTarget.value)} placeholder="Buscar por nome, telefone ou CPF/CNPJ" aria-label="Buscar cliente" className="h-10 w-full rounded-lg border border-borda bg-superficie pr-3 pl-9 text-sm" />
      </label>
      <ul className="divide-y divide-borda rounded-xl border border-borda bg-superficie">
        {lista.map((c) => (
          <li key={c.id}>
            <Link to={`/comercial/clientes/${c.id}`} className="flex flex-wrap items-center gap-3 px-4 py-3 hover:bg-fundo">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{c.nome}</p>
                <p className="text-xs text-texto-suave">{c.telefone} · {ROTULO_ORIGEM[c.origem]}</p>
              </div>
              <span className="flex flex-wrap gap-1">
                {negocios.filter((n) => n.clienteId === c.id).map((n) => (
                  <Etiqueta key={n.id} tom={n.tipo === 'planejados' ? 'primaria' : 'petroleo'}>{n.tipo === 'planejados' ? 'Planejados' : 'Soltos'}: {n.situacao === 'aberto' ? ROTULO_ETAPA[n.etapa] : n.situacao}</Etiqueta>
                ))}
              </span>
            </Link>
          </li>
        ))}
        {lista.length === 0 ? <li className="px-4 py-6 text-sm text-texto-suave">Nenhum cliente encontrado.</li> : null}
      </ul>
    </section>
  );
}
