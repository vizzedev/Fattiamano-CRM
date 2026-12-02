/**
 * DMC:    FTT-30-00-90-100A
 * Título: Comercial › Base › Dados fictícios do protótipo
 * BREX:   FTT-00-00-00-022A
 */
import type { Ambiente, Atividade, Cliente, Negocio } from './schemas';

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

export const CLIENTES_EXEMPLO: readonly Cliente[] = [
  { id: 'c1', nome: 'Paula e Tiago Andrade', telefone: '(67) 99999-0101', email: 'paula@exemplo.com', documento: '000.000.001-91', endereco: 'Ed. Aurora, apto 701', origem: 'arquiteto' },
  { id: 'c2', nome: 'Marina e Rafael Costa', telefone: '(67) 99999-0102', email: 'marina@exemplo.com', documento: '000.000.002-72', endereco: 'Ed. Horizonte, apto 1802', origem: 'instagram' },
  { id: 'c3', nome: 'Clínica Bem Viver', telefone: '(67) 3333-0103', email: 'contato@bemviver.exemplo', documento: '00.000.000/0001-03', endereco: 'Rua das Palmeiras, 120', origem: 'indicacao' },
  { id: 'c4', nome: 'Casa Ipê', telefone: '(67) 99999-0104', email: 'casaipe@exemplo.com', documento: '000.000.004-34', endereco: 'Cond. Ipês, casa 14', origem: 'loja' },
  { id: 'c5', nome: 'Família Duarte', telefone: '(67) 99999-0105', email: 'duarte@exemplo.com', documento: '000.000.005-15', endereco: 'Ed. Mirante, apto 302', origem: 'whatsapp' },
  { id: 'c6', nome: 'Escritório Norte', telefone: '(67) 3333-0106', email: 'adm@norte.exemplo', documento: '00.000.000/0001-06', endereco: 'Av. Afonso Pena, 2000', origem: 'arquiteto' },
];

const base = {
  situacao: 'aberto', vendedora: 'Cristina', projetista: 'Letícia', captacao: 'Cristina', arquiteto: '',
  versaoProjeto: 1, descontoPct: 0, parcelasSaldo: 5, atividades: [],
} as const satisfies Partial<Negocio>;

export const NEGOCIOS_EXEMPLO: readonly Negocio[] = [
  { ...base, id: 'n1', clienteId: 'c1', titulo: 'Apartamento Aurora', tipo: 'planejados', etapa: 'devolutiva', arquiteto: 'Arq. Zênite',
    proximoContato: dia(1), ultimoContato: dia(-3), ambientes: AMBIENTES_COMPLETO, descontoPct: 9, parcelasSaldo: 5,
    aprovacao: { descontoPct: 9, situacao: 'pendente', pedidoPor: 'Cristina' },
    atividades: [at(-3, 'reuniao', 'Apresentação na loja. Cliente pediu ilha maior na cozinha.', 'Cristina'), at(-8, 'projeto', 'Projeto R1 importado do PROMOB, 8 ambientes.', 'Letícia'), at(-15, 'visita', 'Visita ao apartamento com a projetista.', 'Letícia')] },
  { ...base, id: 'n2', clienteId: 'c1', titulo: 'Mesa de jantar e cadeiras', tipo: 'soltos', etapa: 'envio_proposta', proximoContato: dia(2), ultimoContato: dia(-3), ambientes: AMBIENTES_SOLTOS },
  { ...base, id: 'n3', clienteId: 'c2', titulo: 'Apartamento Horizonte', tipo: 'planejados', etapa: 'contato', vendedora: 'Juliana', captacao: 'Juliana', arquiteto: 'Studio Lume',
    proximoContato: dia(0), ultimoContato: dia(-1), ambientes: [], atividades: [at(-1, 'contato', 'Primeiro contato pelo Instagram. Quer cozinha e dois dormitórios.', 'Juliana')] },
  { ...base, id: 'n4', clienteId: 'c3', titulo: 'Consultórios e recepção', tipo: 'planejados', etapa: 'contato', vendedora: 'Fernanda', captacao: 'Fernanda', proximoContato: dia(-1), ultimoContato: dia(-6), versaoProjeto: 0, ambientes: [] },
  { ...base, id: 'n5', clienteId: 'c4', titulo: 'Casa Ipê', tipo: 'planejados', etapa: 'projeto', projetista: 'Gabriel', proximoContato: dia(3), ultimoContato: dia(-2), versaoProjeto: 0, ambientes: [] },
  { ...base, id: 'n6', clienteId: 'c5', titulo: 'Apartamento Mirante', tipo: 'planejados', etapa: 'congelado', vendedora: 'Juliana', captacao: 'Juliana', proximoContato: dia(44), ultimoContato: dia(-10), retomarEm: dia(44), ambientes: AMBIENTES_COZINHA },
  { ...base, id: 'n7', clienteId: 'c6', titulo: 'Escritório Norte', tipo: 'planejados', etapa: 'fechamento', vendedora: 'Fernanda', captacao: 'Fernanda', arquiteto: 'Arq. Zênite', proximoContato: dia(5), ultimoContato: dia(-1), ambientes: AMBIENTES_COZINHA, descontoPct: 4 },
  { ...base, id: 'n8', clienteId: 'c2', titulo: 'Poltronas da sala', tipo: 'soltos', etapa: 'contato', vendedora: 'Juliana', captacao: 'Juliana', proximoContato: dia(1), ultimoContato: dia(-1), versaoProjeto: 0, ambientes: [] },
];
