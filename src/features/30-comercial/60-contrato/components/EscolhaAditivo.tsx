/**
 * DMC:    FTT-30-60-60-400A
 * Título: Comercial › Contrato › Contrato novo ou termo aditivo a um contrato do mesmo endereço da obra
 * BREX:   FTT-00-00-00-022A
 *
 * Pedido de 15/12: quando o cliente (ou outro cadastro com o mesmo endereço da obra) já tem contrato, quem
 * emite escolhe se este negócio vira um contrato novo ou um termo aditivo ao contrato existente.
 */
import { Painel } from '@/components/ui';

export interface Candidato {
  readonly id: string;
  readonly numero: string;
  readonly titulo: string;
}

interface Props {
  readonly candidatos: readonly Candidato[];
  /** null = contrato novo; id = aditivo daquele negócio; undefined = ainda não escolheu. */
  readonly escolha: string | null | undefined;
  readonly escolher: (e: string | null) => void;
}

const OPCAO = 'flex cursor-pointer items-start gap-2 rounded-xl px-2 py-1.5 text-sm hover:bg-fundo';

export function EscolhaAditivo({ candidatos, escolha, escolher }: Props) {
  return (
    <Painel titulo="Contrato novo ou aditivo">
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-2 text-sm text-texto-suave">Este endereço de obra já tem contrato. O aditivo usa o número do contrato com -A1, -A2… e sai como termo curto.</legend>
        {candidatos.map((c) => (
          <label key={c.id} className={OPCAO}>
            <input type="radio" name="aditivo" checked={escolha === c.id} onChange={() => escolher(c.id)} className="mt-0.5 h-4 w-4 shrink-0 accent-primaria" />
            <span className="min-w-0">Aditivo ao contrato <strong className="tabular-nums">{c.numero}</strong> <span className="block break-words text-xs text-texto-suave">{c.titulo}</span></span>
          </label>
        ))}
        <label className={OPCAO}>
          <input type="radio" name="aditivo" checked={escolha === null} onChange={() => escolher(null)} className="mt-0.5 h-4 w-4 shrink-0 accent-primaria" />
          <span>Contrato novo <span className="block text-xs text-texto-suave">Número próprio e texto completo do contrato.</span></span>
        </label>
      </fieldset>
    </Painel>
  );
}
