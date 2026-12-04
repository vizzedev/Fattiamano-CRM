/**
 * DMC:    FTT-30-70-10-400A
 * Título: Comercial › Gestão › Campos numéricos de parâmetros e prazos
 * BREX:   FTT-00-00-00-022A
 */
import { CampoMoeda } from '@/components/ui';
import type { Prazos } from '../../00-base/schemas';
import type { Parametros } from '../../30-negociacao/logic';

export interface CampoNumero<K extends string> {
  readonly chave: K;
  readonly rotulo: string;
  readonly sufixo: string;
  /** Valor em reais: campo com R$ e separador de milhar. */
  readonly moeda?: boolean;
}

export const CAMPOS_PARAMETROS: readonly CampoNumero<keyof Parametros>[] = [
  { chave: 'markup', rotulo: 'Markup sobre a fábrica', sufixo: '×' },
  { chave: 'parcelasSemJuros', rotulo: 'Parcelas sem juros', sufixo: 'x' },
  { chave: 'jurosMensalPct', rotulo: 'Juros Pix acima do limite', sufixo: '% a.m.' },
  { chave: 'volumeCartaoMensal', rotulo: 'Volume mensal no cartão (faixa de taxa)', sufixo: 'por mês', moeda: true },
  { chave: 'fretePct', rotulo: 'Frete (sobre a fábrica)', sufixo: '%' },
  { chave: 'montagemPct', rotulo: 'Montagem (sobre a fábrica)', sufixo: '%' },
  { chave: 'impostoPct', rotulo: 'Imposto (sobre a venda)', sufixo: '%' },
  { chave: 'operacionalPct', rotulo: 'Operacional (sobre a venda)', sufixo: '%' },
  { chave: 'comissaoProjetistaPct', rotulo: 'Comissão projetista', sufixo: '%' },
  { chave: 'comissaoGerentePct', rotulo: 'Comissão gerente', sufixo: '%' },
  { chave: 'comissaoVendedoraPct', rotulo: 'Comissão vendedora (estimativa; a DRE usa a faixa do mês)', sufixo: '%' },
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
  /** Mensagem do campo inválido (vazio quando está certo). */
  readonly erroDe?: (chave: K, valor: number) => string;
}

/** Valor em reais ganha separador de milhar; os demais seguem como número. */
function Numero<K extends string>({ c, valor, aoMudar, borda, invalido }: { readonly c: CampoNumero<K>; readonly valor: number; readonly aoMudar: (v: number) => void; readonly borda: string; readonly invalido: boolean }) {
  if (c.moeda) {
    return <CampoMoeda valor={valor} aoMudar={(v) => aoMudar(Number.isNaN(v) ? 0 : v)} aria-invalid={invalido ? true : undefined} className={`h-10 w-full rounded-lg border text-sm ${borda}`} />;
  }
  return (
    <input type="number" step="0.01" min={0} value={valor} onChange={(e) => aoMudar(Number(e.currentTarget.value))} aria-invalid={invalido ? true : undefined}
      className={`h-10 w-full min-w-0 rounded-lg border bg-superficie px-2 text-sm text-texto tabular-nums ${borda}`} />
  );
}

export function GradeNumeros<K extends string>({ campos, valores, padrao, aoMudar, erroDe }: Props<K>) {
  return (
    <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
      {campos.map((c) => {
        const erro = erroDe?.(c.chave, valores[c.chave]) ?? '';
        const mudou = valores[c.chave] !== padrao[c.chave];
        return (
          <label key={c.chave} className="flex min-w-0 flex-col justify-end gap-1 text-xs text-texto-suave">
            <span className="leading-tight">{c.rotulo}</span>
            <span className="flex items-center gap-2">
              <Numero c={c} valor={valores[c.chave]} aoMudar={(v) => aoMudar(c.chave, v)} borda={erro ? 'border-erro' : mudou ? 'border-primaria' : 'border-borda'} invalido={erro !== ''} />
              <span className="w-16 shrink-0 text-xs">{c.sufixo}</span>
            </span>
            {erro ? <span role="alert" className="text-erro">{erro}</span> : <span className={mudou ? 'text-primaria' : ''}>padrão {padrao[c.chave].toLocaleString('pt-BR')}</span>}
          </label>
        );
      })}
    </div>
  );
}
