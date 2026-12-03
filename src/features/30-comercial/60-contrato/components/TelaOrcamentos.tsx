/**
 * DMC:    FTT-30-60-40-400A
 * Título: Comercial › Contrato › Lista central de orçamentos e contratos
 * BREX:   FTT-00-00-00-022A
 */
import { Link } from 'react-router-dom';
import { DollarSign, FileText, Handshake, ScrollText } from 'lucide-react';
import { pode, type Perfil } from '@/features/10-acesso';
import { brl } from '@/lib/formato';
import { usePaginacaoLocal } from '@/lib/usePaginacao';
import { MostrarMais } from '@/components/ui';
import { codigoDoNegocio } from '../../00-base/funis';
import type { Negocio } from '../../00-base/schemas';
import { clienteDe, useComercial } from '../../00-base/store';
import { propostaDoNegocio } from '../../30-negociacao/doNegocio';
import { rotuloVersao } from '../../00-base/logic';

const TH = 'px-3 py-3 text-left text-[11px] font-semibold tracking-wide text-texto-suave uppercase';
const TD = 'px-3 py-3';
const ACAO = 'inline-flex items-center gap-1 rounded-md border border-borda px-2 py-1 text-xs font-medium hover:border-primaria hover:text-primaria';

function situacao(n: Negocio): { readonly texto: string; readonly classe: string } {
  if (n.assinadoEm) return { texto: 'Assinado', classe: 'bg-sucesso/15 text-sucesso' };
  if (n.contrato) return { texto: 'Contrato emitido', classe: 'bg-petroleo/15 text-petroleo' };
  if (n.aprovacao?.situacao === 'pendente') return { texto: 'Aguardando alçada', classe: 'bg-alerta/15 text-alerta' };
  if (n.aprovacao?.situacao === 'aprovada') return { texto: 'Liberado', classe: 'bg-sucesso/15 text-sucesso' };
  return { texto: 'Em negociação', classe: 'bg-borda/60 text-texto' };
}


export function TelaOrcamentos({ perfil }: { readonly perfil: Perfil }) {
  const { negocios, clientes, config } = useComercial();
  const minha = perfil.papel === 'vendedor' ? perfil.nome.split(' ')[0] ?? '' : '';
  const lista = negocios.filter((n) => n.situacao !== 'perdido' && n.ambientes.some((a) => a.ativo) && (minha === '' || n.vendedora === minha));
  const { visiveis, restantes, mostrarMais } = usePaginacaoLocal(lista, 40);
  const total = lista.reduce((s, n) => s + (propostaDoNegocio(n, config.parametros)?.negociado ?? 0), 0);
  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-[16rem] flex-1 text-sm text-texto-suave">{lista.length} {lista.length === 1 ? 'proposta' : 'propostas'} · {brl(total)}. Para importar um PROMOB novo, abra a mesa do negócio.</p>
        {pode(perfil, 'gestao') ? <Link to="/comercial/comissoes" className={ACAO}><DollarSign size={14} aria-hidden /> Comissões</Link> : null}
      </header>
      <div className="overflow-x-auto clay rounded-3xl">
        <table className="w-full min-w-[56rem] text-sm">
          <thead className="bg-borda/25"><tr><th className={TH}>Proposta</th><th className={TH}>Cliente</th><th className={TH}>Vendedor(a)</th><th className={TH}>Status</th><th className={`${TH} text-right`}>Valor</th><th className={`${TH} text-right`}>Ações</th></tr></thead>
          <tbody className="cascata">
            {visiveis.map((n) => {
              const s = situacao(n);
              return (
                <tr key={n.id} className="border-t border-borda">
                  <td className={TD}><p className="font-mono text-xs">{codigoDoNegocio(n)}</p><p className="text-xs text-texto-suave">{n.titulo}{n.versaoProjeto > 0 ? ` · ${rotuloVersao(n.versaoProjeto)}` : ''}</p></td>
                  <td className={`${TD} font-medium`}>{clienteDe(clientes, n.clienteId)?.nome ?? '—'}</td>
                  <td className={TD}>{n.vendedora}</td>
                  <td className={TD}><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${s.classe}`}>{s.texto}</span></td>
                  <td className={`${TD} text-right font-semibold tabular-nums`}>{brl(propostaDoNegocio(n, config.parametros)?.negociado ?? 0)}</td>
                  <td className={`${TD} text-right`}>
                    <span className="inline-flex gap-1">
                      <Link to={`/comercial/negocios/${n.id}/proposta`} className={ACAO}><Handshake size={14} aria-hidden /> Mesa</Link>
                      <Link to={`/comercial/negocios/${n.id}/orcamento`} className={ACAO}><FileText size={14} aria-hidden /> Orçamento</Link>
                      {n.contrato ? <Link to={`/comercial/negocios/${n.id}/contrato`} className={ACAO}><ScrollText size={14} aria-hidden /> Contrato</Link> : <span aria-hidden className={`${ACAO} invisible`}><ScrollText size={14} /> Contrato</span>}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <MostrarMais restantes={restantes} mostrarMais={mostrarMais} />
    </section>
  );
}
