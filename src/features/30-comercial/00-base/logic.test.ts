/**
 * DMC:    FTT-30-00-00-700A
 * Título: Comercial › Base › Testes das regras do funil
 * BREX:   FTT-00-00-00-022A
 */
import { alteraONegocio, nomesDoPerfil } from './edicao';
import { contratosParaAditivo, numeroDoAditivo } from './logic';
import { describe, expect, it } from 'vitest';
import { NEGOCIOS_EXEMPLO } from './exemplos';
import { alertaDoNegocio, DIAS_ALERTA_PARADO, etapasDeVoltaAoFunil, podeMoverPara, podeVoltarAoFunilEm, titulosComNovoNome } from './logic';
import type { Compromisso, Negocio } from './schemas';

const primeiro = NEGOCIOS_EXEMPLO[0];
if (!primeiro) throw new Error('Exemplos vazios');
const base: Negocio = { ...primeiro, etapa: 'lead', status: 'em_contato', etapaDesde: '2026-12-01', compromissos: [], situacao: 'aberto', aprovacao: undefined, ultimoContato: '2026-12-01' };
const visita = (status: Compromisso['status'], inicio: string): Compromisso => ({ id: 'v', tipo: 'visita', status, inicio, duracaoMin: 60, local: 'Showroom', responsavel: 'X', observacao: '' });

describe('alertaDoNegocio', () => {
  it('avisa parado a partir de 3 dias sem movimento', () => {
    expect(DIAS_ALERTA_PARADO).toBe(3);
    expect(alertaDoNegocio(base, '2026-12-03T12:00:00Z')).toBeNull();
    expect(alertaDoNegocio(base, '2026-12-04T12:00:00Z')).toEqual({ tipo: 'parado', dias: 3 });
  });
  it('não conta parado enquanto o compromisso futuro aguarda', () => {
    const n: Negocio = { ...base, etapa: 'visita', compromissos: [visita('agendado', '2026-12-20T10:00')] };
    expect(alertaDoNegocio(n, '2026-12-10T12:00:00Z')).toBeNull();
  });
  it('avisa compromisso que passou sem ser marcado', () => {
    const n: Negocio = { ...base, etapa: 'visita', compromissos: [visita('confirmado', '2026-12-02T10:00')] };
    expect(alertaDoNegocio(n, '2026-12-03T09:00:00Z')).toEqual({ tipo: 'vencido' });
  });
  it('avisa projeto fora do prazo', () => {
    const n: Negocio = { ...base, etapa: 'projeto', status: 'em_desenvolvimento', prazoProjeto: '2026-12-05' };
    expect(alertaDoNegocio(n, '2026-12-06T09:00:00Z')).toEqual({ tipo: 'prazo_projeto' });
  });
  it('aprovação pendente tem prioridade na negociação', () => {
    const n: Negocio = { ...base, etapa: 'negociacao', aprovacao: { descontoPct: 10, situacao: 'pendente', pedidoPor: 'X' } };
    expect(alertaDoNegocio(n, '2026-12-20T00:00:00Z')).toEqual({ tipo: 'aprovacao' });
  });
  it('card bloqueado não conta como parado até a previsão', () => {
    const n: Negocio = { ...base, bloqueio: { motivo: 'Aguardando cliente', previsao: '2026-12-10', proximaAcao: '', desde: '2026-12-01' } };
    expect(alertaDoNegocio(n, '2026-12-08T12:00:00Z')).toBeNull();
    expect(alertaDoNegocio(n, '2026-12-11T12:00:00Z')).toEqual({ tipo: 'bloqueio_vencido' });
  });
  it('negócio perdido não gera alerta', () => {
    expect(alertaDoNegocio({ ...base, situacao: 'perdido' }, '2026-12-20T00:00:00Z')).toBeNull();
  });
});

describe('podeMoverPara', () => {
  it('não vai para contrato sem ambientes', () => {
    expect(podeMoverPara({ ...base, ambientes: [] }, 'contrato').ok).toBe(false);
  });
  it('não vai para contrato com desconto pendente', () => {
    const n: Negocio = { ...base, aprovacao: { descontoPct: 10, situacao: 'pendente', pedidoPor: 'X' } };
    expect(podeMoverPara(n, 'contrato').ok).toBe(false);
  });
  it('não vai para contrato sem contrato emitido (igual ao banco)', () => {
    expect(podeMoverPara({ ...base, contrato: undefined }, 'contrato').ok).toBe(false);
    expect(podeMoverPara({ ...base, contrato: { numero: '00001/2026', emitidoEm: '2026-12-01', emitidoPor: 'X' } }, 'contrato').ok).toBe(true);
  });
  it('soltos não têm briefing', () => {
    expect(podeMoverPara({ ...base, tipo: 'soltos' }, 'briefing').ok).toBe(false);
  });
});

describe('titulosComNovoNome', () => {
  const doCliente: Negocio = { ...base, id: 'a', clienteId: 'c1', titulo: 'João Maria' };
  const outroTitulo: Negocio = { ...base, id: 'b', clienteId: 'c1', titulo: 'Cozinha da praia' };
  const outroCliente: Negocio = { ...base, id: 'c', clienteId: 'c2', titulo: 'João Maria' };
  const lista = [doCliente, outroTitulo, outroCliente];

  it('troca o título que ainda era o nome antigo do cliente', () => {
    const r = titulosComNovoNome(lista, 'c1', 'João Maria', 'Lara Cerantola');
    expect(r.map((n) => n.titulo)).toEqual(['Lara Cerantola', 'Cozinha da praia', 'João Maria']);
    expect(r[1]).toBe(outroTitulo);
    expect(r[2]).toBe(outroCliente);
  });

  it('não mexe em nada quando o nome não mudou ou ficou vazio', () => {
    expect(titulosComNovoNome(lista, 'c1', 'João Maria', ' João Maria ')).toBe(lista);
    expect(titulosComNovoNome(lista, 'c1', 'João Maria', '  ')).toBe(lista);
  });
});

describe('cliente de volta ao funil', () => {
  it('oferece as etapas do funil do tipo, menos Contrato', () => {
    expect(etapasDeVoltaAoFunil('soltos')).toEqual(['lead', 'visita', 'negociacao', 'nutricao']);
    expect(etapasDeVoltaAoFunil('planejados')).toContain('projeto');
    expect(podeVoltarAoFunilEm('planejados', 'contrato')).toBe(false);
    expect(podeVoltarAoFunilEm('soltos', 'projeto')).toBe(false);
  });
});

describe('quem altera o negócio (vendedor vê tudo, mexe só nos seus)', () => {
  it('vendedor altera só os negócios dele; os outros perfis seguem a matriz', () => {
    const meus = nomesDoPerfil({ id: 'p1', nome: 'Juliana Souza' }, [{ perfilId: 'p1', nome: 'Juliana' }, { perfilId: 'p2', nome: 'Fernanda' }]);
    expect(meus).toEqual(['Juliana']);
    expect(alteraONegocio('vendedor', meus, { id: 'n1', vendedora: 'Juliana' })).toBe(true);
    expect(alteraONegocio('vendedor', meus, { id: 'n2', vendedora: 'Fernanda' })).toBe(false);
    expect(alteraONegocio('vendedor', meus, { id: 'n2', vendedora: 'Fernanda' }, new Set(['n2']))).toBe(true);
    expect(alteraONegocio('gerente_comercial', meus, { id: 'n2', vendedora: 'Fernanda' })).toBe(true);
  });
  it('sem cadastro ligado ao login, vale o primeiro nome', () => {
    expect(nomesDoPerfil({ id: 'p9', nome: 'Cristina Alves' }, [])).toEqual(['Cristina']);
  });
});

describe('termo aditivo', () => {
  const neg = (id: string, clienteId: string, contrato?: { numero: string; principalId?: string }) =>
    ({ id, clienteId, contrato: contrato ? { emitidoEm: '2026-12-01T10:00:00Z', emitidoPor: 'x', ...contrato } : undefined });
  it('numera A1, A2… a partir do contrato principal', () => {
    const lista = [neg('p', 'c1', { numero: '00012/2026' }), neg('a1', 'c1', { numero: '00012/2026-A1', principalId: 'p' })];
    expect(numeroDoAditivo('00012/2026', 'p', lista)).toBe('00012/2026-A2');
    expect(numeroDoAditivo('00013/2026', 'q', lista)).toBe('00013/2026-A1');
  });
  it('oferece contratos do mesmo cliente ou do mesmo endereço da obra, sem aditivos', () => {
    const obras: Record<string, string> = { c1: 'Rua das Flores, 10 - Campo Grande', c2: 'rua das flores 10, campo grande', c3: 'Outra rua' };
    const lista = [
      neg('novo', 'c1'), neg('p1', 'c1', { numero: '00001/2026' }), neg('p2', 'c2', { numero: '00002/2026' }),
      neg('p3', 'c3', { numero: '00003/2026' }), neg('a', 'c1', { numero: '00001/2026-A1', principalId: 'p1' }),
    ];
    expect(contratosParaAditivo(neg('novo', 'c1'), lista, (id) => obras[id] ?? '').map((n) => n.id).sort()).toEqual(['p1', 'p2']);
  });
});
