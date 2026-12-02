/**
 * DMC:    FTT-30-70-60-400A
 * Título: Comercial › Gestão › Tabela de taxas do cartão (faixa em uso destacada)
 * BREX:   FTT-00-00-00-022A
 */
import { Painel } from '@/components/ui';
import { FAIXAS_CARTAO, faixaDoVolume, ROTULO_FAIXA_CARTAO, TABELA_CARTAO } from '../../30-negociacao/cartao';

const PARCELAS = Array.from({ length: 12 }, (_, i) => i + 1);

export function TabelaCartao({ volumeMensal }: { readonly volumeMensal: number }) {
  const atual = faixaDoVolume(volumeMensal);
  return (
    <Painel titulo="Taxas do cartão por faixa">
      <p className="mb-3 text-xs text-texto-suave">Em uso: <strong className="text-texto">{ROTULO_FAIXA_CARTAO[atual]}</strong>, pelo volume mensal informado acima. A taxa entra uma vez sobre o saldo.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] text-right text-xs tabular-nums">
          <thead>
            <tr className="text-texto-suave"><th className="py-1 pr-3 text-left font-medium">Faixa</th>{PARCELAS.map((n) => <th key={n} className="px-1 py-1 font-medium">{n}×</th>)}</tr>
          </thead>
          <tbody>
            {FAIXAS_CARTAO.map((f) => (
              <tr key={f} className={`border-t border-borda ${f === atual ? 'bg-primaria-suave font-semibold' : ''}`}>
                <th scope="row" className="py-1.5 pr-3 text-left font-medium">{ROTULO_FAIXA_CARTAO[f]}</th>
                {TABELA_CARTAO[f].map((t, i) => <td key={PARCELAS.at(i)} className="px-1 py-1.5">{t.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}%</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Painel>
  );
}
