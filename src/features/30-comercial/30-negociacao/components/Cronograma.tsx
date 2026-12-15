/**
 * DMC:    FTT-30-30-60-400A
 * Título: Comercial › Negociação › Cronograma de pagamento
 * BREX:   FTT-00-00-00-022A
 */
import { Painel } from '@/components/ui';
import { brl, data } from '@/lib/formato';
import type { ContaBancaria } from '../../00-base/schemas';
import type { Parcela } from '../pagamento';

export function TabelaParcelas({ parcelas, contas }: { readonly parcelas: readonly Parcela[]; readonly contas: readonly ContaBancaria[] }) {
  const conta = (id: string): string => contas.find((c) => c.id === id)?.apelido ?? 'A definir';
  return (
    <table className="w-full text-sm">
      <thead><tr className="text-left text-xs text-texto-suave"><th className="py-1 font-medium">Parcela</th><th className="font-medium">Vencimento</th><th className="hidden font-medium sm:table-cell">Conta</th><th className="text-right font-medium">Valor</th></tr></thead>
      <tbody>
        {parcelas.map((x) => (
          <tr key={`${x.grupo}-${x.numero}`} className="border-t border-borda">
            <td className="py-1.5 pr-2 whitespace-nowrap">{x.grupo === 'entrada' ? 'Entrada' : 'Saldo'} {x.numero}<span className="block text-xs text-texto-suave sm:hidden">{conta(x.contaId)}</span></td>
            <td className="pr-2 whitespace-nowrap tabular-nums">{data(x.vencimento)}</td>
            <td className="hidden pr-2 text-texto-suave sm:table-cell">{conta(x.contaId)}</td>
            <td className="text-right whitespace-nowrap tabular-nums">{brl(x.valor)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot><tr className="border-t-2 border-borda font-semibold"><td className="py-1.5" colSpan={2}>Total</td><td className="hidden sm:table-cell" /><td className="text-right tabular-nums">{brl(parcelas.reduce((s, x) => s + x.valor, 0))}</td></tr></tfoot>
    </table>
  );
}

export function Cronograma({ parcelas, contas, avisoPedido }: { readonly parcelas: readonly Parcela[]; readonly contas: readonly ContaBancaria[]; readonly avisoPedido: boolean }) {
  return (
    <Painel titulo="Cronograma (assinando hoje)">
      {avisoPedido ? <p role="alert" className="mb-3 rounded-lg bg-alerta/10 p-2 text-xs text-alerta">Há parcela da entrada vencendo depois da data prevista do pedido à fábrica.</p> : null}
      <TabelaParcelas parcelas={parcelas} contas={contas} />
    </Painel>
  );
}
