/**
 * DMC:    FTT-30-70-10-400A
 * Título: Comercial › Gestão › Campos numéricos de parâmetros e prazos
 * BREX:   FTT-00-00-00-022A
 */
import type { Prazos } from '../../00-base/schemas';
import type { Parametros } from '../../30-negociacao/logic';

export interface CampoNumero<K extends string> {
  readonly chave: K;
  readonly rotulo: string;
  readonly sufixo: string;
}

export const CAMPOS_PARAMETROS: readonly CampoNumero<keyof Parametros>[] = [
  { chave: 'markup', rotulo: 'Markup sobre a fábrica', sufixo: '×' },
  { chave: 'parcelasSemJuros', rotulo: 'Parcelas sem juros', sufixo: 'x' },
  { chave: 'jurosMensalPct', rotulo: 'Juros Pix acima do limite', sufixo: '% a.m.' },
  { chave: 'volumeCartaoMensal', rotulo: 'Volume mensal no cartão (faixa de taxa)', sufixo: 'R$/mês' },
  { chave: 'fretePct', rotulo: 'Frete (sobre a fábrica)', sufixo: '%' },
  { chave: 'montagemPct', rotulo: 'Montagem (sobre a fábrica)', sufixo: '%' },
  { chave: 'impostoPct', rotulo: 'Imposto (sobre a venda)', sufixo: '%' },
  { chave: 'operacionalPct', rotulo: 'Operacional (sobre a venda)', sufixo: '%' },
  { chave: 'comissaoProjetistaPct', rotulo: 'Comissão projetista', sufixo: '%' },
  { chave: 'comissaoGerentePct', rotulo: 'Comissão gerente', sufixo: '%' },
  { chave: 'comissaoVendedoraPct', rotulo: 'Comissão vendedora', sufixo: '%' },
  { chave: 'comissaoArquitetoPct', rotulo: 'RT padrão do arquiteto', sufixo: '%' },
];

export const CAMPOS_PRAZOS: readonly CampoNumero<keyof Prazos>[] = [
  { chave: 'entregaDias', rotulo: 'Entrega na cidade', sufixo: 'dias' },
  { chave: 'inicioMontagemDiasUteis', rotulo: 'Início da montagem', sufixo: 'dias úteis' },
  { chave: 'conclusaoMontagemDias', rotulo: 'Conclusão da montagem', sufixo: 'dias' },
  { chave: 'avariaDias', rotulo: 'Reposição por avaria', sufixo: 'dias' },
  { chave: 'validadeOrcamentoDias', rotulo: 'Validade do orçamento', sufixo: 'dias' },
];

interface Props<K extends string> {
  readonly campos: readonly CampoNumero<K>[];
  readonly valores: Readonly<Record<K, number>>;
  readonly padrao: Readonly<Record<K, number>>;
  readonly aoMudar: (chave: K, valor: number) => void;
}

export function GradeNumeros<K extends string>({ campos, valores, padrao, aoMudar }: Props<K>) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {campos.map((c) => (
        <label key={c.chave} className="flex flex-col gap-1 text-xs text-texto-suave">
          <span className="flex justify-between"><span>{c.rotulo}</span><span>padrão {padrao[c.chave].toLocaleString('pt-BR')}</span></span>
          <span className="flex items-center gap-2">
            <input type="number" step="0.01" min={0} value={valores[c.chave]} onChange={(e) => aoMudar(c.chave, Number(e.currentTarget.value))}
              className={`h-10 w-full rounded-lg border bg-superficie px-2 text-sm text-texto tabular-nums ${valores[c.chave] === padrao[c.chave] ? 'border-borda' : 'border-primaria'}`} />
            <span className="w-16 shrink-0 text-xs">{c.sufixo}</span>
          </span>
        </label>
      ))}
    </div>
  );
}
