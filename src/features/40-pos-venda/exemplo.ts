/**
 * DMC:    FTT-40-00-20-200A
 * Título: Pós-venda › Base › Obras de exemplo da fase 0 (dados fictícios)
 * BREX:   FTT-00-00-00-022A
 *
 * Clientes e valores inventados, um ou dois por etapa, para a experiência ser conferida antes do banco.
 */
import type { AmbienteObra, Obra } from './schemas';

const amb = (nome: string, valorNf: number, extra: Partial<AmbienteObra> = {}): AmbienteObra => ({
  nome, valorNf, situacao: 'aguardando', fotos: 0, ...extra,
});

const BASE = { cidade: 'Campo Grande/MS', posObra: [] } as const;

export const OBRAS_EXEMPLO: readonly Obra[] = [
  {
    ...BASE, id: 'ex-01', codigo: 'PL-0141', cliente: 'Marina Albuquerque', vendedora: 'Paula', projetista: 'Rafael', arquiteto: 'Estúdio Linha',
    etapa: 'aguardando_entrada', status: 'parcial', diasNaEtapa: 2, assinadoEm: '2026-12-03', valorContrato: 86_400, entrada: 38_000, entradaVezes: 2, entradaPagas: 1,
    saldoVezes: 6, saldoPagas: 0, custoFabrica: 34_200, pedidos: [], ambientes: [amb('Cozinha', 31_000), amb('Dormitório casal', 22_500)],
  },
  {
    ...BASE, id: 'ex-02', codigo: 'PL-0138', cliente: 'Henrique e Lívia Prado', vendedora: 'Renata', projetista: 'Camila',
    etapa: 'medicao', status: 'agendada', diasNaEtapa: 7, assinadoEm: '2026-11-21', valorContrato: 142_000, entrada: 63_900, entradaVezes: 1, entradaPagas: 1,
    saldoVezes: 6, saldoPagas: 0, custoFabrica: 58_700, pedidos: [],
    ambientes: [amb('Cozinha', 44_000), amb('Living', 28_000), amb('Suíte master', 31_500), amb('Lavanderia', 9_800)],
  },
  {
    ...BASE, id: 'ex-03', codigo: 'PL-0133', cliente: 'Clínica Bem Viver', vendedora: 'Paula', projetista: 'Rafael', arquiteto: 'Ana Moraes Arquitetura',
    etapa: 'implantacao', status: 'implantar', diasNaEtapa: 1, assinadoEm: '2026-11-08', valorContrato: 97_300, entrada: 48_650, entradaVezes: 3, entradaPagas: 3,
    saldoVezes: 5, saldoPagas: 1, custoFabrica: 41_900,
    pedidos: [{ numero: 'F-22871', ambientes: ['Recepção', 'Consultório 1', 'Consultório 2'], custo: 41_900, situacao: 'enviado' }],
    ambientes: [amb('Recepção', 36_000), amb('Consultório 1', 18_400), amb('Consultório 2', 18_400)],
  },
  {
    ...BASE, id: 'ex-04', codigo: 'PL-0127', cliente: 'Otávio Rezende', vendedora: 'Renata', projetista: 'Camila',
    etapa: 'producao', status: 'producao', diasNaEtapa: 9, assinadoEm: '2026-10-24', valorContrato: 64_800, entrada: 25_000, entradaVezes: 2, entradaPagas: 2,
    saldoVezes: 6, saldoPagas: 1, custoFabrica: 29_300,
    pedidos: [{ numero: 'F-22790', ambientes: ['Cozinha', 'Área gourmet'], custo: 29_300, situacao: 'producao', implantadoEm: '2026-11-12', previsaoDespacho: '2026-12-18' }],
    ambientes: [amb('Cozinha', 28_500), amb('Área gourmet', 17_900)],
  },
  {
    ...BASE, id: 'ex-05', codigo: 'PL-0119', cliente: 'Família Tavares', vendedora: 'Paula', projetista: 'Rafael', arquiteto: 'Estúdio Linha',
    etapa: 'frete', status: 'caminho', diasNaEtapa: 3, assinadoEm: '2026-10-02', valorContrato: 118_500, entrada: 59_250, entradaVezes: 2, entradaPagas: 2,
    saldoVezes: 6, saldoPagas: 2, custoFabrica: 52_100,
    pedidos: [{ numero: 'F-22655', ambientes: ['Cozinha', 'Dormitório 1', 'Dormitório 2', 'Home office'], custo: 52_100, situacao: 'despachado', implantadoEm: '2026-10-20', previsaoDespacho: '2026-12-02' }],
    frete: { transportadora: 'TransSul Cargas', saida: '2026-12-03', previsao: '2026-12-09' },
    ambientes: [amb('Cozinha', 39_000), amb('Dormitório 1', 21_000), amb('Dormitório 2', 19_500), amb('Home office', 12_400)],
  },
  {
    ...BASE, id: 'ex-06', codigo: 'PL-0108', cliente: 'Beatriz Nogueira', vendedora: 'Renata', projetista: 'Camila',
    etapa: 'montagem', status: 'montando', diasNaEtapa: 5, assinadoEm: '2026-09-15', valorContrato: 76_900, entrada: 34_600, entradaVezes: 1, entradaPagas: 1,
    saldoVezes: 6, saldoPagas: 2, custoFabrica: 33_800,
    pedidos: [
      { numero: 'F-22510', ambientes: ['Cozinha', 'Suíte'], custo: 27_600, situacao: 'entregue', implantadoEm: '2026-09-29' },
      { numero: 'F-22702', ambientes: ['Banheiro (reposição de porta)'], custo: 6_200, situacao: 'producao', implantadoEm: '2026-11-18', previsaoDespacho: '2026-12-15' },
    ],
    frete: { transportadora: 'TransSul Cargas', saida: '2026-11-24', previsao: '2026-11-28', chegada: '2026-11-28' },
    ambientes: [
      amb('Cozinha', 30_500, { equipe: 'Equipe Jonas', agendadoPara: '2026-12-01', situacao: 'concluido', fotos: 12, concluidoEm: '2026-12-04' }),
      amb('Suíte', 24_000, { equipe: 'Equipe Jonas', agendadoPara: '2026-12-05', situacao: 'montando', fotos: 6 }),
      amb('Banheiro', 8_300, { equipe: 'Equipe Marcos', agendadoPara: '2026-12-17', situacao: 'aguardando', fotos: 0 }),
    ],
  },
  {
    ...BASE, id: 'ex-07', codigo: 'PL-0097', cliente: 'Rodrigo Siqueira', vendedora: 'Paula', projetista: 'Rafael',
    etapa: 'vistoria', status: 'termo', diasNaEtapa: 5, assinadoEm: '2026-08-28', valorContrato: 54_200, entrada: 24_400, entradaVezes: 2, entradaPagas: 2,
    saldoVezes: 6, saldoPagas: 3, custoFabrica: 22_900,
    pedidos: [{ numero: 'F-22398', ambientes: ['Cozinha', 'Lavanderia'], custo: 22_900, situacao: 'entregue', implantadoEm: '2026-09-10' }],
    frete: { transportadora: 'Rápido MS', saida: '2026-11-03', previsao: '2026-11-07', chegada: '2026-11-06' },
    ambientes: [
      amb('Cozinha', 33_000, { equipe: 'Equipe Marcos', agendadoPara: '2026-11-16', situacao: 'concluido', fotos: 15, concluidoEm: '2026-11-21' }),
      amb('Lavanderia', 9_400, { equipe: 'Equipe Marcos', agendadoPara: '2026-11-24', situacao: 'concluido', fotos: 7, concluidoEm: '2026-11-25' }),
    ],
  },
  {
    ...BASE, id: 'ex-08', codigo: 'PL-0081', cliente: 'Larissa Campos', vendedora: 'Renata', projetista: 'Camila', arquiteto: 'Ana Moraes Arquitetura',
    etapa: 'ajustes', status: 'abertas', diasNaEtapa: 18, assinadoEm: '2026-07-30', valorContrato: 92_000, entrada: 41_400, entradaVezes: 2, entradaPagas: 2,
    saldoVezes: 6, saldoPagas: 4, custoFabrica: 40_100,
    pedidos: [{ numero: 'F-22201', ambientes: ['Cozinha', 'Living', 'Suíte'], custo: 40_100, situacao: 'entregue', implantadoEm: '2026-08-14' }],
    frete: { transportadora: 'Rápido MS', saida: '2026-10-06', previsao: '2026-10-10', chegada: '2026-10-09' },
    ambientes: [
      amb('Cozinha', 35_000, { equipe: 'Equipe Jonas', agendadoPara: '2026-10-13', situacao: 'concluido', fotos: 14, concluidoEm: '2026-10-17' }),
      amb('Living', 26_000, { equipe: 'Equipe Jonas', agendadoPara: '2026-10-20', situacao: 'concluido', fotos: 9, concluidoEm: '2026-10-23' }),
      amb('Suíte', 22_000, { equipe: 'Equipe Marcos', agendadoPara: '2026-10-21', situacao: 'concluido', fotos: 10, concluidoEm: '2026-10-26' }),
    ],
    termo: { forma: 'whatsapp', em: '2026-10-28', por: 'Coordenação do pós-venda' },
    posObra: [
      { data: '2026-11-18', descricao: 'Regular porta do armário da suíte', feito: true },
      { data: '2026-12-10', descricao: 'Visita de 45 dias: conferir puxadores da cozinha', feito: false },
      { data: '2026-12-27', descricao: 'Visita de 60 dias e encerramento', feito: false },
    ],
  },
];
