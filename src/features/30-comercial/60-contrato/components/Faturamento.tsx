/**
 * DMC:    FTT-30-60-50-400A
 * Título: Comercial › Contrato › Faturamento da nota fiscal (integral ou parcial) informado no fechamento
 * BREX:   FTT-00-00-00-022A
 *
 * Pedido de 15/12 ("meia nota"): no fechamento, quem emite informa se a nota fiscal sai com o valor
 * inteiro ou só com parte dele. Fica no plano de pagamento do negócio; não entra no texto do contrato.
 */
import { Painel } from '@/components/ui';
import { brl } from '@/lib/formato';
import { ajustarPagamento } from '../../00-base/acoes-negocio';
import type { Negocio } from '../../00-base/schemas';

const CAMPO = 'h-9 w-20 clay-campo rounded-xl px-2 text-sm tabular-nums';

/** Texto curto do faturamento: "Nota integral" ou "Nota parcial: 50% (R$ …)". */
export function textoFaturamento(pct: number | undefined, total: number): string {
  if (pct === undefined) return 'Faturamento ainda não informado';
  if (pct >= 100) return 'Nota fiscal integral';
  return `Nota fiscal parcial: ${pct.toLocaleString('pt-BR')}% do valor (${brl((total * pct) / 100)})`;
}

interface Props {
  readonly negocio: Negocio;
  readonly total: number;
  readonly autor: string;
  /** Contrato emitido ou perfil sem permissão: só mostra. */
  readonly soLeitura: boolean;
}

export function Faturamento({ negocio, total, autor, soLeitura }: Props) {
  const pct = negocio.pagamento.notaFiscalPct;
  const mudar = (v: number) => ajustarPagamento(negocio.id, { notaFiscalPct: v }, autor);
  if (soLeitura) return <p className="text-sm text-texto-suave">{textoFaturamento(pct, total)}.</p>;
  const parcial = pct !== undefined && pct < 100;
  const opcao = 'flex cursor-pointer items-center gap-2 text-sm';
  return (
    <Painel titulo="Faturamento parcial">
      <fieldset className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <legend className="mb-2 text-sm text-texto-suave">Informe como sai a nota fiscal desta venda antes de emitir o contrato. Na nota parcial, o imposto da DRE conta só a parte com nota.</legend>
        <label className={opcao}><input type="radio" name="faturamento" checked={pct !== undefined && !parcial} onChange={() => mudar(100)} className="h-4 w-4 accent-primaria" /> Nota integral</label>
        <label className={opcao}><input type="radio" name="faturamento" checked={parcial} onChange={() => mudar(50)} className="h-4 w-4 accent-primaria" /> Nota parcial</label>
        {parcial ? (
          <label className="flex items-center gap-2 text-sm">
            <input type="number" min={1} max={99} value={pct} aria-label="Percentual com nota fiscal" className={CAMPO}
              onChange={(e) => { const v = Math.round(Number(e.currentTarget.value)); if (v >= 1 && v <= 99) mudar(v); }} />
            % do valor <span className="text-texto-suave tabular-nums">({brl((total * pct) / 100)} com nota)</span>
          </label>
        ) : null}
      </fieldset>
    </Painel>
  );
}
