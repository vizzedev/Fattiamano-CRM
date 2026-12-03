/**
 * DMC:    FTT-30-70-30-400A
 * Título: Comercial › Gestão › Trilha de auditoria
 * BREX:   FTT-00-00-00-022A
 *
 * Com o banco ligado, o histórico vem por página (50 por vez) e a busca roda no banco: a tela abre
 * leve mesmo com anos de registros. No protótipo, pagina a lista em memória.
 */
import { useDeferredValue, useState } from 'react';
import { FUSO_LOJA } from '@/lib/formato';
import { usePaginacaoLocal, usePaginacaoServidor } from '@/lib/usePaginacao';
import { MostrarMais, Painel } from '@/components/ui';
import { lerHistorico } from '../../00-base/banco/api';
import { useSincronia } from '../../00-base/banco/sincronia';
import type { RegistroAuditoria } from '../../00-base/schemas';
import { useComercial } from '../../00-base/store';

const hora = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO_LOJA, dateStyle: 'short', timeStyle: 'short' });
const TAMANHO = 50;

function useHistorico(termo: string) {
  const { auditoria } = useComercial();
  const { modo, versao } = useSincronia();
  const doBanco = modo === 'banco';
  const local = auditoria.filter((r) => termo === '' || `${r.usuario} ${r.acao} ${r.detalhe}`.toLowerCase().includes(termo));
  const paginaLocal = usePaginacaoLocal(local, TAMANHO, termo);
  const paginaBanco = usePaginacaoServidor<RegistroAuditoria>(['historico', termo, versao], (p) => lerHistorico(p, termo), doBanco);
  return doBanco ? paginaBanco : { ...paginaLocal, erro: '' };
}

export function TelaAuditoria() {
  const [filtro, setFiltro] = useState('');
  const termo = useDeferredValue(filtro.trim().toLowerCase());
  const { visiveis, restantes, mostrarMais, carregando, erro } = useHistorico(termo);
  return (
    <section className="flex w-full min-w-0 flex-col gap-4">
      <h1 className="sr-only">Histórico de alterações</h1>
      <input value={filtro} onChange={(e) => setFiltro(e.currentTarget.value)} placeholder="Filtrar por pessoa, ação ou detalhe" aria-label="Filtrar histórico" className="h-10 clay-campo rounded-xl px-3 text-sm" />
      <Painel>
        {erro ? <p role="alert" className="text-sm text-erro">{erro}</p> : null}
        {visiveis.length === 0 && !carregando && !erro ? <p className="text-sm text-texto-suave">Nada registrado ainda. Descontos, aprovações, contratos, importações e cadastros aparecem aqui.</p> : null}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <tbody className="cascata">
              {visiveis.map((r) => (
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
        <MostrarMais restantes={restantes} mostrarMais={mostrarMais} carregando={carregando} className="mt-2" />
      </Painel>
    </section>
  );
}
