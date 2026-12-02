/**
 * DMC:    FTT-30-70-30-400A
 * Título: Comercial › Gestão › Trilha de auditoria
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Painel } from '@/components/ui';
import { useComercial } from '../../00-base/store';

const hora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export function TelaAuditoria() {
  const { auditoria } = useComercial();
  const [filtro, setFiltro] = useState('');
  const termo = filtro.trim().toLowerCase();
  const lista = auditoria.filter((r) => termo === '' || `${r.usuario} ${r.acao} ${r.detalhe}`.toLowerCase().includes(termo));
  return (
    <section className="mx-auto flex max-w-5xl flex-col gap-4">
      <h1 className="text-2xl font-semibold">Histórico de alterações</h1>
      <input value={filtro} onChange={(e) => setFiltro(e.currentTarget.value)} placeholder="Filtrar por pessoa, ação ou detalhe" aria-label="Filtrar histórico" className="h-10 rounded-lg border border-borda bg-superficie px-3 text-sm" />
      <Painel>
        {lista.length === 0 ? <p className="text-sm text-texto-suave">Nada registrado ainda. Descontos, aprovações, contratos, importações e cadastros aparecem aqui.</p> : null}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <tbody>
              {lista.map((r) => (
                <tr key={r.id} className="border-t border-borda first:border-0">
                  <td className="py-2 pr-3 text-xs whitespace-nowrap text-texto-suave">{hora.format(new Date(r.data))}</td>
                  <td className="pr-3 whitespace-nowrap">{r.usuario}</td>
                  <td className="pr-3 font-medium whitespace-nowrap">{r.acao}</td>
                  <td className="text-texto-suave">{r.detalhe}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Painel>
    </section>
  );
}
