/**
 * DMC:    FTT-30-00-90-100A
 * Título: Comercial › Base › Dados fictícios do protótipo
 * BREX:   FTT-00-00-00-022A
 */
import { PARAMETROS_PADRAO } from '../30-negociacao/logic';
import type { PlanoPagamento } from '../30-negociacao/pagamento';
import type { Briefing } from '../80-fila/briefing';
import type { Ambiente, Atividade, Cliente, Compromisso, Configuracao, Negocio, PedidoOrcamento, Profissional, ResponsaveisEtapa } from './schemas';

const dia = (deslocamento: number): string => new Date(Date.now() + deslocamento * 86_400_000).toISOString().slice(0, 10);

const amb = (ordem: number, nome: string, custoFabrica: number, cor: string): Ambiente => ({
  id: `amb-${ordem}`, ordem, nome: `${String(ordem).padStart(2, '0')}. ${nome}`, custoFabrica, cor,
  puxador: 'Puxador cava line', ferragem: 'Dobradiças com amortecedor - HAFELE', observacao: 'INCLUSO: Perfil de LED.', ativo: true,
});

const AMBIENTES_COMPLETO: readonly Ambiente[] = [
  amb(1, 'Living', 28802.95, 'MDP Cinamomo'), amb(2, 'Forro Living', 3799.93, 'MDP Cinamomo'),
  amb(3, 'Cozinha', 29720.41, 'MDP Nude Vel'), amb(4, 'Sala de TV', 9378.66, 'MDP Cinamomo e Nude Vel'),
  amb(5, 'Despensa', 2096.05, 'MDP Nude Vel'), amb(6, 'Lavanderia', 8129.86, 'MDP Nude Vel'),
  amb(7, 'Suíte Master', 16120.4, 'MDP Freijó'), amb(8, 'BH Master', 4054.83, 'MDP Branco TX'),
];
const AMBIENTES_COZINHA: readonly Ambiente[] = [amb(1, 'Cozinha', 20697.36, 'MDP Beige e Macadâmia')];
const AMBIENTES_SOLTOS: readonly Ambiente[] = [amb(1, 'Mesa de jantar 8 lugares', 6200, 'Freijó natural'), amb(2, 'Cadeiras (8 un.)', 4480, 'Linho cru')];

const at = (d: number, tipo: Atividade['tipo'], texto: string, autor: string): Atividade => ({ id: `at-${d}-${texto.length}`, data: dia(d), tipo, texto, autor });

const cli = (id: string, nome: string, [tel, email, doc, end]: readonly [string, string, string, string], origem: Cliente['origem']): Cliente => ({
  id, tipoPessoa: doc.length > 14 ? 'pj' : 'pf', nome, telefone: tel, email, documento: doc, endereco: end, enderecoObra: end, origem,
});

export const CLIENTES_EXEMPLO: readonly Cliente[] = [
  cli('c1', 'Paula e Tiago Andrade', ['(67) 99999-0101', 'paula@exemplo.com', '000.000.001-91', 'Ed. Aurora, apto 701, Campo Grande/MS'], 'arquiteto'),
  cli('c2', 'Marina e Rafael Costa', ['(67) 99999-0102', 'marina@exemplo.com', '000.000.002-72', 'Ed. Horizonte, apto 1802, Campo Grande/MS'], 'instagram'),
  cli('c3', 'Clínica Bem Viver', ['(67) 3333-0103', 'contato@bemviver.exemplo', '00.000.003/0001-25', 'Rua das Palmeiras, 120, Campo Grande/MS'], 'indicacao'),
  cli('c4', 'Casa Ipê', ['(67) 99999-0104', 'casaipe@exemplo.com', '000.000.004-34', 'Cond. Ipês, casa 14, Campo Grande/MS'], 'loja'),
  cli('c5', 'Família Duarte', ['(67) 99999-0105', 'duarte@exemplo.com', '000.000.005-15', 'Ed. Mirante, apto 302, Campo Grande/MS'], 'whatsapp'),
  cli('c7', 'Helena Rocha', ['(67) 99999-0107', 'helena@exemplo.com', '000.000.007-87', 'Cond. Damha, casa 3, Campo Grande/MS'], 'instagram'),
  cli('c8', 'Diego Nunes', ['(67) 99999-0108', 'diego@exemplo.com', '000.000.008-68', 'Ed. Solar, apto 51, Campo Grande/MS'], 'site'),
  cli('c9', 'Família Torres', ['(67) 99999-0109', 'torres@exemplo.com', '000.000.009-49', 'Cond. Alphaville, casa 22, Campo Grande/MS'], 'indicacao'),
  cli('c10', 'Lucas Martins', ['(67) 99999-0110', 'lucas@exemplo.com', '000.000.010-82', 'Ed. Bela Vista, apto 903, Campo Grande/MS'], 'loja'),
  cli('c6', 'Escritório Norte', ['(67) 3333-0106', 'adm@norte.exemplo', '00.000.006/0001-69', 'Av. Afonso Pena, 2000, Campo Grande/MS'], 'arquiteto'),
];

const prof = (id: string, tipo: Profissional['tipo'], nome: string, [escritorio, percentualPadrao]: readonly [string, number?] = ['']): Profissional => ({
  id, tipo, nome, escritorio, telefone: '(67) 99999-0000', email: '', documento: '', chavePix: '', percentualPadrao, ativo: true,
});

export const PROFISSIONAIS_EXEMPLO: readonly Profissional[] = [
  prof('p1', 'arquiteto', 'Arq. Zênite', ['Zênite Arquitetura', 10]),
  prof('p2', 'arquiteto', 'Studio Lume', ['Studio Lume Interiores', 8]),
  prof('p3', 'indicador', 'Clube da Obra', ['Construtora parceira', 3]), prof('p10', 'indicador', 'Diretoria', ['Fattiamano', 0]),
  prof('p4', 'projetista', 'Letícia'), prof('p5', 'projetista', 'Gabriel'), prof('p6', 'projetista', 'Ana Flávia'),
  prof('p7', 'vendedora', 'Cristina'), prof('p8', 'vendedora', 'Juliana'), prof('p9', 'vendedora', 'Fernanda'),
];

/** Quem cuida de cada etapa, como no processo da loja. */
export const RESPONSAVEIS_PADRAO: ResponsaveisEtapa = {
  lead: 'vendedor', visita: 'vendedor', briefing: 'projetista', projeto: 'projetista', apresentacao: 'vendedor',
  ajustes: 'projetista', negociacao: 'vendedor', contrato: 'vendedor', nutricao: 'vendedor',
};

export const CONFIGURACAO_EXEMPLO: Configuracao = {
  empresa: {
    cabecalho: 'FATTIAMANO — BOA VISTA PLANEJADOS', razaoSocial: 'BVB Indústria e Comércio de Móveis Ltda.', cnpj: '43.915.700/0001-19',
    endereco: 'Rua dos Jardins, n. 218 – sala 04, Bairro Residencial Damha II, CEP. 79.046-048, cidade de Campo Grande, MS', enderecoLoja: 'Rua Dr. Paulo Machado, 200 - Royal Park, Campo Grande/MS', cidade: 'Campo Grande/MS',
    fabrica: 'Boa Vista', origemFabrica: 'Nova Boa Vista/RS', foro: 'Campo Grande/MS',
  },
  parametros: PARAMETROS_PADRAO,
  prazos: { entregaDias: 45, inicioMontagemDiasUteis: 7, conclusaoMontagemDias: 45, avariaDias: 40, validadeOrcamentoDias: 10 },
  contas: [
    { id: 'cb1', apelido: 'Fábrica (entrada)', banco: '000 - Banco Exemplo', agencia: '0001', conta: '12345-6', titular: 'Fábrica Exemplo Ltda.', documento: '00.000.000/0001-00' },
    { id: 'cb2', apelido: 'Loja (parcelas)', banco: '000 - Banco Exemplo', agencia: '0001', conta: '65432-1', titular: 'Loja Exemplo Ltda.', documento: '00.000.000/0002-00' },
  ],
  contaFabricaId: 'cb1',
  proximoContrato: 24,
  responsaveis: RESPONSAVEIS_PADRAO,
};

export const planoPadrao = (pedidoEmDias = 20): PlanoPagamento => ({
  entradaVezes: 1, dataPedidoFabrica: dia(pedidoEmDias), contaEntradaId: 'cb1', modalidade: 'pix', parcelasSaldo: 5, diaVencimento: 10, contaSaldoId: 'cb2',
});

/** Data e hora relativas a hoje, no formato do compromisso. */
const quando = (deslocamento: number, hora: string): string => `${dia(deslocamento)}T${hora}`;

const comp = (tipo: Compromisso['tipo'], status: Compromisso['status'], [inicio, responsavel, local = 'Showroom']: readonly [string, string, string?]): Compromisso => ({
  id: `cp-${tipo}-${inicio}`, tipo, status, inicio, duracaoMin: 60, local, responsavel, observacao: '',
});

const BRIEFING_EXEMPLO: Briefing = {
  gerais: { estilo: ['Moderno'], marca_de_ferragens: 'Blum', led: true },
  ambientes: [{ id: 'bf-cozinha', nome: 'Cozinha', valores: { cor_principal: 'Freijó', portas: 12, gavetas: 6 } }],
  atualizadoPor: 'Gabriel', atualizadoEm: `${dia(-1)}T18:30:00.000Z`,
};

const neg = (o: Pick<Negocio, 'id' | 'clienteId' | 'titulo' | 'tipo' | 'etapa' | 'ultimoContato' | 'ambientes'> & Partial<Negocio>): Negocio => ({
  situacao: 'aberto', vendedora: 'Cristina', projetista: 'Letícia', captacaoTipo: 'vendedora', captacao: o.vendedora ?? 'Cristina', arquiteto: '', rtPct: 10,
  etapaDesde: o.ultimoContato, status: 'aguardando', compromissos: [], proximoContato: dia(1),
  versaoProjeto: o.ambientes.length > 0 ? 1 : 0, descontoPct: 0, pagamento: planoPadrao(), atividades: [], ...o,
});

const ped = (descricao: string, prazo: number, pedidoPor: string, desde: number): PedidoOrcamento => ({
  descricao, prazo: prazo === 0 ? '' : dia(prazo), pedidoPor, pedidoEm: `${dia(desde)}T13:00:00.000Z`,
});

export const NEGOCIOS_EXEMPLO: readonly Negocio[] = [
  neg({ id: 'n1', pedido: ped('Apartamento inteiro: cozinha com ilha, living, suíte e closet.', -6, 'Cristina', -20), clienteId: 'c1', titulo: 'Apartamento Aurora', tipo: 'planejados', etapa: 'negociacao', arquiteto: 'Arq. Zênite', captacaoTipo: 'arquiteto', captacao: 'Arq. Zênite',
    ultimoContato: dia(-1), ambientes: AMBIENTES_COMPLETO, descontoPct: 9,
    aprovacao: { descontoPct: 9, situacao: 'pendente', pedidoPor: 'Cristina' },
    compromissos: [comp('visita', 'realizado', [quando(-20, '10:00'), 'Cristina']), comp('briefing', 'realizado', [quando(-15, '15:00'), 'Letícia', 'Apartamento']), comp('apresentacao', 'realizado', [quando(-3, '18:00'), 'Cristina'])],
    atividades: [at(-3, 'reuniao', 'Apresentação na loja. Cliente pediu ilha maior na cozinha.', 'Cristina'), at(-8, 'projeto', 'Projeto R1 importado do PROMOB, 8 ambientes.', 'Letícia'), at(-15, 'visita', 'Briefing no apartamento com a projetista.', 'Letícia')] }),
  neg({ id: 'n2', clienteId: 'c1', titulo: 'Mesa de jantar e cadeiras', tipo: 'soltos', etapa: 'negociacao', ultimoContato: dia(-3), ambientes: AMBIENTES_SOLTOS }),
  neg({ id: 'n3', clienteId: 'c2', titulo: 'Apartamento Horizonte', tipo: 'planejados', etapa: 'visita', vendedora: 'Juliana', arquiteto: 'Studio Lume', rtPct: 8, ultimoContato: dia(-1), ambientes: [],
    compromissos: [comp('visita', 'agendado', [quando(0, '14:00'), 'Juliana'])], atividades: [at(-1, 'contato', 'Primeiro contato pelo Instagram. Quer cozinha e dois dormitórios.', 'Juliana')] }),
  neg({ id: 'n4', clienteId: 'c3', titulo: 'Consultórios e recepção', tipo: 'planejados', etapa: 'lead', status: 'em_contato', vendedora: 'Fernanda', captacaoTipo: 'indicador', captacao: 'Clube da Obra', ultimoContato: dia(-4), ambientes: [] }),
  neg({ id: 'n5', pedido: ped('Cozinha, lavanderia e dois dormitórios. Cliente gosta de madeira clara.', 4, 'Cristina', -9), clienteId: 'c4', titulo: 'Casa Ipê', tipo: 'planejados', etapa: 'projeto', status: 'pronto', projetista: 'Gabriel', ultimoContato: dia(-1), ambientes: [], prazoProjeto: dia(2),
    compromissos: [comp('visita', 'realizado', [quando(-18, '11:00'), 'Cristina']), comp('briefing', 'realizado', [quando(-13, '09:00'), 'Gabriel', 'Obra'])] }),
  neg({ id: 'n6', clienteId: 'c5', titulo: 'Apartamento Mirante', tipo: 'planejados', etapa: 'nutricao', vendedora: 'Juliana', ultimoContato: dia(-10), retomarEm: dia(20), ambientes: AMBIENTES_COZINHA }),
  neg({ id: 'n7', pedido: ped('Recepção, sala de reunião e estações de trabalho.', 0, 'Fernanda', -40), clienteId: 'c6', titulo: 'Escritório Norte', tipo: 'planejados', etapa: 'contrato', situacao: 'ganho', vendedora: 'Fernanda', arquiteto: 'Arq. Zênite', captacaoTipo: 'arquiteto', captacao: 'Arq. Zênite', projetista: 'Ana Flávia',
    ultimoContato: dia(-1), ambientes: AMBIENTES_COZINHA, descontoPct: 4, pagamento: { ...planoPadrao(), entradaVezes: 2 }, assinadoEm: dia(-1),
    contrato: { numero: '00023/2026', emitidoEm: dia(-2), emitidoPor: 'Fernanda' } }),
  neg({ id: 'n8', clienteId: 'c2', titulo: 'Poltronas da sala', tipo: 'soltos', etapa: 'lead', status: 'novo', vendedora: 'Juliana', ultimoContato: dia(0), ambientes: [] }),
  neg({ id: 'n9', clienteId: 'c7', titulo: 'Casa Damha', tipo: 'planejados', etapa: 'visita', vendedora: 'Fernanda', ultimoContato: dia(-1), ambientes: [],
    compromissos: [comp('visita', 'agendado', [quando(1, '10:00'), 'Fernanda'])] }),
  neg({ id: 'n10', projetista: '', pedido: ped('Cozinha americana e home office. Quer ver opções de cor.', 12, 'Cristina', -1), clienteId: 'c8', titulo: 'Apartamento Solar', tipo: 'planejados', etapa: 'visita', ultimoContato: dia(-1), ambientes: [],
    compromissos: [comp('visita', 'realizado', [quando(-1, '16:00'), 'Cristina'])] }),
  neg({ id: 'n11', pedido: ped('Casa térrea: cozinha gourmet, área de churrasco e três suítes.', 15, 'Juliana', -3), briefing: BRIEFING_EXEMPLO, clienteId: 'c9', titulo: 'Casa Alphaville', tipo: 'planejados', etapa: 'briefing', vendedora: 'Juliana', projetista: 'Gabriel', ultimoContato: dia(-2), ambientes: [],
    compromissos: [comp('visita', 'realizado', [quando(-6, '15:00'), 'Juliana']), comp('briefing', 'confirmado', [quando(2, '15:00'), 'Gabriel', 'Obra'])] }),
  neg({ id: 'n12', clienteId: 'c10', titulo: 'Apartamento Bela Vista', tipo: 'planejados', etapa: 'projeto', status: 'em_desenvolvimento', projetista: 'Gabriel', ultimoContato: dia(-6), prazoProjeto: dia(9), ambientes: [],
    bloqueio: { motivo: 'Aguardando medida ou informação', previsao: dia(3), proximaAcao: 'Cobrar a planta da cozinha com a construtora', desde: dia(-2) },
    compromissos: [comp('visita', 'realizado', [quando(-12, '10:00'), 'Cristina']), comp('briefing', 'realizado', [quando(-6, '14:00'), 'Gabriel'])] }),
  neg({ id: 'n13', clienteId: 'c8', titulo: 'Sofá e rack', tipo: 'soltos', etapa: 'visita', ultimoContato: dia(-1), ambientes: [] }),
];
