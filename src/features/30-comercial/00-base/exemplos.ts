/**
 * DMC:    FTT-30-00-90-100A
 * Título: Comercial › Base › Dados fictícios do protótipo
 * BREX:   FTT-00-00-00-022A
 */
import { PARAMETROS_PADRAO } from '../30-negociacao/logic';
import type { PlanoPagamento } from '../30-negociacao/pagamento';
import type { Ambiente, Atividade, Cliente, Configuracao, Negocio, Profissional } from './schemas';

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
  cli('c6', 'Escritório Norte', ['(67) 3333-0106', 'adm@norte.exemplo', '00.000.006/0001-69', 'Av. Afonso Pena, 2000, Campo Grande/MS'], 'arquiteto'),
];

const prof = (id: string, tipo: Profissional['tipo'], nome: string, [escritorio, percentualPadrao]: readonly [string, number?] = ['']): Profissional => ({
  id, tipo, nome, escritorio, telefone: '(67) 99999-0000', email: '', documento: '', chavePix: '', percentualPadrao, ativo: true,
});

export const PROFISSIONAIS_EXEMPLO: readonly Profissional[] = [
  prof('p1', 'arquiteto', 'Arq. Zênite', ['Zênite Arquitetura', 10]),
  prof('p2', 'arquiteto', 'Studio Lume', ['Studio Lume Interiores', 8]),
  prof('p3', 'indicador', 'Clube da Obra', ['Construtora parceira', 3]),
  prof('p4', 'projetista', 'Letícia'), prof('p5', 'projetista', 'Gabriel'), prof('p6', 'projetista', 'Ana Flávia'),
  prof('p7', 'vendedora', 'Cristina'), prof('p8', 'vendedora', 'Juliana'), prof('p9', 'vendedora', 'Fernanda'),
];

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
};

export const planoPadrao = (pedidoEmDias = 20): PlanoPagamento => ({
  entradaVezes: 1, dataPedidoFabrica: dia(pedidoEmDias), contaEntradaId: 'cb1', modalidade: 'pix', parcelasSaldo: 5, diaVencimento: 10, contaSaldoId: 'cb2',
});

const neg = (o: Pick<Negocio, 'id' | 'clienteId' | 'titulo' | 'tipo' | 'etapa' | 'proximoContato' | 'ultimoContato' | 'ambientes'> & Partial<Negocio>): Negocio => ({
  situacao: 'aberto', vendedora: 'Cristina', projetista: 'Letícia', captacaoTipo: 'vendedora', captacao: o.vendedora ?? 'Cristina', arquiteto: '', rtPct: 10,
  versaoProjeto: o.ambientes.length > 0 ? 1 : 0, descontoPct: 0, pagamento: planoPadrao(), atividades: [], ...o,
});

export const NEGOCIOS_EXEMPLO: readonly Negocio[] = [
  neg({ id: 'n1', clienteId: 'c1', titulo: 'Apartamento Aurora', tipo: 'planejados', etapa: 'devolutiva', arquiteto: 'Arq. Zênite', captacaoTipo: 'arquiteto', captacao: 'Arq. Zênite',
    proximoContato: dia(1), ultimoContato: dia(-3), ambientes: AMBIENTES_COMPLETO, descontoPct: 9,
    aprovacao: { descontoPct: 9, situacao: 'pendente', pedidoPor: 'Cristina' },
    atividades: [at(-3, 'reuniao', 'Apresentação na loja. Cliente pediu ilha maior na cozinha.', 'Cristina'), at(-8, 'projeto', 'Projeto R1 importado do PROMOB, 8 ambientes.', 'Letícia'), at(-15, 'visita', 'Visita ao apartamento com a projetista.', 'Letícia')] }),
  neg({ id: 'n2', clienteId: 'c1', titulo: 'Mesa de jantar e cadeiras', tipo: 'soltos', etapa: 'envio_proposta', proximoContato: dia(2), ultimoContato: dia(-3), ambientes: AMBIENTES_SOLTOS }),
  neg({ id: 'n3', clienteId: 'c2', titulo: 'Apartamento Horizonte', tipo: 'planejados', etapa: 'contato', vendedora: 'Juliana', arquiteto: 'Studio Lume', rtPct: 8,
    proximoContato: dia(0), ultimoContato: dia(-1), ambientes: [], atividades: [at(-1, 'contato', 'Primeiro contato pelo Instagram. Quer cozinha e dois dormitórios.', 'Juliana')] }),
  neg({ id: 'n4', clienteId: 'c3', titulo: 'Consultórios e recepção', tipo: 'planejados', etapa: 'contato', vendedora: 'Fernanda', captacaoTipo: 'indicador', captacao: 'Clube da Obra', proximoContato: dia(-1), ultimoContato: dia(-6), ambientes: [] }),
  neg({ id: 'n5', clienteId: 'c4', titulo: 'Casa Ipê', tipo: 'planejados', etapa: 'projeto', projetista: 'Gabriel', proximoContato: dia(3), ultimoContato: dia(-2), ambientes: [] }),
  neg({ id: 'n6', clienteId: 'c5', titulo: 'Apartamento Mirante', tipo: 'planejados', etapa: 'congelado', vendedora: 'Juliana', proximoContato: dia(44), ultimoContato: dia(-10), retomarEm: dia(44), ambientes: AMBIENTES_COZINHA }),
  neg({ id: 'n7', clienteId: 'c6', titulo: 'Escritório Norte', tipo: 'planejados', etapa: 'fechamento', situacao: 'ganho', vendedora: 'Fernanda', arquiteto: 'Arq. Zênite', captacaoTipo: 'arquiteto', captacao: 'Arq. Zênite', projetista: 'Ana Flávia',
    proximoContato: dia(5), ultimoContato: dia(-1), ambientes: AMBIENTES_COZINHA, descontoPct: 4, pagamento: { ...planoPadrao(), entradaVezes: 2 } }),
  neg({ id: 'n8', clienteId: 'c2', titulo: 'Poltronas da sala', tipo: 'soltos', etapa: 'contato', vendedora: 'Juliana', proximoContato: dia(1), ultimoContato: dia(-1), ambientes: [] }),
];
