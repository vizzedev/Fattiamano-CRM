/**
 * DMC:    FTT-30-70-90-700A
 * Título: Comercial › Gestão › Testes dos painéis de gestão
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { NEGOCIOS_EXEMPLO } from '../00-base/exemplos';
import type { Negocio } from '../00-base/schemas';
import { resumoDaCarteira, valorPorEtapa, valorPorPessoa } from './paineis';

const primeiro = NEGOCIOS_EXEMPLO[0];
if (!primeiro) throw new Error('Exemplos vazios');
const base: Negocio = { ...primeiro, etapa: 'lead', situacao: 'aberto', bloqueio: undefined, contrato: undefined, vendedora: 'Ana' };
const contrato = (emitidoEm: string) => ({ numero: '00001/2026', emitidoEm, emitidoPor: 'X' });
const lista: readonly Negocio[] = [
  { ...base, id: 'a', etapa: 'projeto' },
  { ...base, id: 'b', etapa: 'projeto', vendedora: 'Bia', bloqueio: { motivo: 'Outro', previsao: '2026-12-10', proximaAcao: '', desde: '2026-12-01' } },
  { ...base, id: 'c', etapa: 'contrato', situacao: 'ganho', contrato: contrato('2026-12-01T10:00:00Z') },
  { ...base, id: 'd', etapa: 'contrato', situacao: 'ganho', contrato: contrato('2026-11-20T10:00:00Z') },
  { ...base, id: 'e', situacao: 'perdido' },
];
const valores: Readonly<Record<string, number>> = { a: 10000, b: 30000, c: 50000, d: 70000, e: 5000 };
const valorDe = (n: Negocio): number => valores[n.id] ?? 0;

describe('painéis de gestão', () => {
  it('resume carteira, contratos do mês, bloqueios e conversão', () => {
    expect(resumoDaCarteira(lista, valorDe, '2026-12')).toEqual({ abertos: 2, carteira: 40000, contratosMes: 1, valorContratosMes: 50000, ticketMedio: 50000, bloqueados: 1, conversaoPct: 66.7 });
  });
  it('sem fechamentos, ticket e conversão ficam em zero', () => {
    const r = resumoDaCarteira([], valorDe, '2026-12');
    expect([r.ticketMedio, r.conversaoPct]).toEqual([0, 0]);
  });
  it('valor por etapa só conta negócios abertos', () => {
    const projeto = valorPorEtapa(lista, valorDe).find((l) => l.etapa === 'projeto');
    expect(projeto).toEqual({ etapa: 'projeto', qtd: 2, valor: 40000 });
    expect(valorPorEtapa(lista, valorDe).find((l) => l.etapa === 'contrato')?.qtd).toBe(0);
  });
  it('valor por pessoa ordena pela carteira', () => {
    expect(valorPorPessoa(lista, valorDe, '2026-12').map((p) => [p.nome, p.carteira, p.contratos, p.vendido])).toEqual([['Bia', 30000, 0, 0], ['Ana', 10000, 1, 50000]]);
  });
});
