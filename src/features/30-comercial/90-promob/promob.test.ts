/**
 * DMC:    FTT-30-90-00-700A
 * Título: Comercial › Promob › Testes da leitura (.txt e PDF), das sugestões e da importação
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import type { Ambiente } from '../00-base/schemas';
import { descontoParaChegarEm } from '../30-negociacao/logic';
import { amostrasNoTexto, CORES_DE_PARTIDA, problemasDoCatalogo } from './cores';
import { chaveDoAmbiente, importarLeituras, nomeLegivel, ordemFoiMudada, renumerarNomes, reposicionarAmbiente } from './importar';
import { decodificar, lerTxtDoPromob, numero, type PecaDoPromob } from './leitura';
import { lerPdfDoPromob, type PedacoPdf } from './leituraPdf';
import { codigoDaCor, coresQuePesam, nomeDoPuxador, pesosDasCores, sugerirTextos, textoDeFerragem } from './sugestoes';

const CAB = 'Item Quant  Referencia    Descricao                                   Dimensoes        PrecoCT';
/** [item, quantidade, referência, descrição, dimensões, preço] nas colunas fixas do Promob. */
const linha = ([item, qtd, ref, desc, dim, preco]: readonly [string, string, string, string, string, string]): string =>
  `${item.padEnd(5)}${qtd.padEnd(7)}${ref.padEnd(14)}${desc.padEnd(44)}${dim.padEnd(17)}${preco.padStart(9)}`;

const TXT = [
  'Cliente: Cliente Exemplo',
  '-'.repeat(40),
  CAB,
  '-'.repeat(40),
  `${'1'.padEnd(5)}${'2'.padEnd(7)}Conjunto perfiConjunto perfil de led${' '.repeat(22)}0x0x0               220.00`,
  linha(['6', '1', 'PA901 CIN', 'Painel Horizontal MDP', '1699.9x15.3x134', '348.20']),
  `${'7'.padEnd(5)}${'1'.padEnd(7)}${''.padEnd(14)}${'Forro - LED'.padEnd(44)}210.1455x117.2806x1893.00`,
  linha(['8', '1', 'DH35CA', 'Dob. HAFELE Reta Amortecedor', '35x57x12', '10.52']),
  '9    1      lixo sem medida',
  'Total: 671,72',
].join('\r\n');

describe('leitura do .txt do Promob', () => {
  it('entende preço com ponto e total com vírgula', () => {
    expect(numero('450.00')).toBe(450);
    expect(numero('Total: 4000,98'.slice(6))).toBe(4000.98);
    expect(numero('R$ 29.720,41')).toBe(29720.41);
    expect(numero('abc')).toBeNaN();
  });

  it('lê peças, avulsos, medida grudada no preço e confere com o total', () => {
    const l = lerTxtDoPromob(TXT, '03. Cozinha.txt');
    expect(l.ambiente).toBe('03. Cozinha');
    expect(l.cliente).toBe('Cliente Exemplo');
    expect(l.pecas.map((p) => p.preco)).toEqual([220, 348.2, 93, 10.52]);
    expect(l.pecas[0]).toMatchObject({ avulso: true, referencia: '', descricao: 'Conjunto perfil de led', quantidade: 2 });
    expect(l.pecas[1]).toMatchObject({ referencia: 'PA901 CIN', descricao: 'Painel Horizontal MDP', avulso: false });
    expect(l.pecas[2]?.dimensoes).toBe('210.1455x117.2806x18');
    expect(l.totalDoArquivo).toBe(671.72);
    expect(l.custo).toBe(671.72);
    expect(l.avisos.some((a) => a.includes('grudados'))).toBe(true);
    expect(l.avisos.some((a) => a.startsWith('Linha 9'))).toBe(true);
  });

  it('avisa quando a soma não bate e quando o arquivo está vazio', () => {
    expect(lerTxtDoPromob(TXT.replace('Total: 671,72', 'Total: 700,00'), 'a.txt').avisos.some((a) => a.includes('não bate'))).toBe(true);
    expect(lerTxtDoPromob('', 'vazio.txt').pecas).toHaveLength(0);
  });

  it('relê em Windows-1252 quando o UTF-8 falha', () => {
    expect(decodificar(new Uint8Array([0x44, 0x6f, 0x62, 0x72, 0x61, 0x64, 0x69, 0xe7, 0x61]))).toBe('Dobradiça');
    expect(decodificar(new TextEncoder().encode('Suíte'))).toBe('Suíte');
  });
});

const p = (pagina: number, x: number, y: number, texto: string): PedacoPdf => ({ pagina, x, y, largura: texto.length * 4, texto });
const largo = (pedaco: PedacoPdf, largura: number): PedacoPdf => ({ ...pedaco, largura });
const cabecalho = (pagina: number, y: number): PedacoPdf[] => [
  largo(p(pagina, 66, y, 'Item'), 15), largo(p(pagina, 90, y, 'Rep'), 14), largo(p(pagina, 121, y, 'Qtd'), 13), largo(p(pagina, 197, y, 'Referência'), 38),
  largo(p(pagina, 333, y, 'Descrição'), 36), largo(p(pagina, 429, y, 'Dimensões'), 40), largo(p(pagina, 509, y + 4, 'Preço'), 21),
];
const PDF: PedacoPdf[] = [
  p(1, 73, 650, 'Nome:'), p(1, 101, 650, 'Cliente Exemplo'),
  p(1, 68, 530, '- ACESSORIOS'), ...cabecalho(1, 511),
  p(1, 71, 490, '1'), p(1, 94, 490, '1'), p(1, 118, 490, '1 UN'), p(1, 146, 490, 'Perfil de led'), p(1, 291, 490, 'Perfil de led'), p(1, 433, 490, '0 x 0 x 0'), p(1, 504, 490, '110,00'),
  p(1, 69, 471, '32'), p(1, 94, 471, '1'), p(1, 119, 471, '1 un'), p(1, 146, 471, 'D35RCR'), p(1, 291, 476, 'Dobradica BLUM Cto Reto para'), p(1, 288, 467, 'Fecho Toque Normal'), p(1, 421, 471, '35 x 63 x 12'), p(1, 509, 471, '33,96'),
  p(1, 69, 452, '40'), p(1, 94, 452, '1'), p(1, 119, 452, '1 un'), p(1, 146, 452, 'PA901 CIN'), p(1, 291, 452, 'Painel MDP'), p(1, 421, 452, '700 x 15,3 x 400'), p(1, 504, 452, '1.000,00'), p(1, 291, 444, 'Dobradica BLUM Reta SEM'),
  p(1, 498, 430, '1.143,96'),
  p(1, 204, 72, 'Razão social:'), p(1, 223, 59, '©Promob. Todos os direitos reservados.'),
  p(2, 60, 699, '- ACESSORIOS'), ...cabecalho(2, 684), p(2, 291, 668, 'MOLA PARA Fecho Toque Embut'),
  p(2, 69, 640, '41'), p(2, 94, 640, '1'), p(2, 119, 640, '2 un'), p(2, 146, 640, 'PUSI5527 CIN'), p(2, 291, 640, 'Puxador Vert Usinado Ptas CIN'), p(2, 421, 640, '0 x 0 x 1'), p(2, 509, 640, '50,00'),
  largo(p(2, 60, 600, 'Total final:'), 33), largo(p(2, 499, 600, 'R$'), 8), largo(p(2, 508, 600, '1.193,96'), 27),
];

describe('leitura do PDF do Promob', () => {
  const l = lerPdfDoPromob(PDF, 'SALA DE TV.pdf');
  it('monta as peças pelas colunas do cabeçalho e ignora o subtotal', () => {
    expect(l.pecas.map((x) => x.item)).toEqual([1, 32, 40, 41]);
    expect(l.somaDasPecas).toBe(1193.96);
    expect(l.totalDoArquivo).toBe(1193.96);
    expect(l.avisos).toEqual([]);
    expect(l.cliente).toBe('Cliente Exemplo');
  });
  it('junta a descrição quebrada em duas linhas e a que vira a página', () => {
    expect(l.pecas[1]?.descricao).toBe('Dobradica BLUM Cto Reto para Fecho Toque Normal');
    expect(l.pecas[2]?.descricao).toBe('Painel MDP Dobradica BLUM Reta SEM MOLA PARA Fecho Toque Embut');
  });
  it('lê avulso, quantidade, medida e seção', () => {
    expect(l.pecas[0]).toMatchObject({ avulso: true, referencia: '', quantidade: 1, dimensoes: '0x0x0', secao: 'ACESSORIOS' });
    expect(l.pecas[3]).toMatchObject({ quantidade: 2, referencia: 'PUSI5527 CIN', dimensoes: '0x0x1' });
  });
  it('avisa quando não acha a tabela', () => {
    expect(lerPdfDoPromob([p(1, 10, 10, 'Outro documento')], 'x.pdf').avisos[0]).toContain('tabela');
  });
});

const peca = (referencia: string, descricao: string, preco: number, avulso = false): PecaDoPromob => ({ item: 1, quantidade: 1, referencia, descricao, dimensoes: '1x1x1', preco, secao: null, avulso });


describe('sugestões tiradas das peças', () => {
  it('acha o código da cor separado ou grudado, só se o catálogo conhece', () => {
    expect(codigoDaCor('PA901 CIN', CORES_DE_PARTIDA)).toBe('CIN');
    expect(codigoDaCor('PI300BEI', CORES_DE_PARTIDA)).toBe('BEI');
    expect(codigoDaCor('PA901 XYZ', CORES_DE_PARTIDA)).toBeNull();
    expect(codigoDaCor('DH35CA', CORES_DE_PARTIDA)).toBeNull();
  });

  it('tira o branco da caixa quando há outra cor, a menos que passe de 35%', () => {
    const pesos = pesosDasCores([peca('A NUD', '', 700), peca('B BRA', '', 300)], CORES_DE_PARTIDA);
    expect(coresQuePesam(pesos).map((x) => x.codigo)).toEqual(['NUD']);
    const muitoBranco = pesosDasCores([peca('A NUD', '', 600), peca('B BRA', '', 400)], CORES_DE_PARTIDA);
    expect(coresQuePesam(muitoBranco).map((x) => x.codigo)).toEqual(['NUD', 'BRA']);
    expect(coresQuePesam(pesosDasCores([peca('B BRA', '', 10)], CORES_DE_PARTIDA)).map((x) => x.codigo)).toEqual(['BRA']);
  });

  it('escreve os quatro textos como o escritório', () => {
    const s = sugerirTextos([
      peca('PA901 NUD', 'Painel', 600), peca('PA901 CIN', 'Painel', 300), peca('PE1 BRA', 'Caixa', 40), peca('PE2 ZZZ', 'Outra', 1),
      peca('DH35CA', 'Dob. HAFELE Reta Amortecedor', 10), peca('CPIA400T', 'Invis Hafele Plus Abert Total Amort 400', 70),
      peca('D35', 'Dob. Blum CTO L SEM MOLA FECHO TOQUE', 5), peca('P04', 'PUX.KEN 128MM DOURADO MATTE', 30), peca('X', 'Puxador Sotile Aba', 9),
      peca('', 'Perfil de led', 50, true), peca('', 'Itens extras - Cozinha', 800, true), peca('', 'Pe para base', 40, true), peca('', 'Nicho iluminado', 90, true),
    ], CORES_DE_PARTIDA);
    expect(s.cor).toBe('MDP Nude Vel e Cinamomo.');
    expect(s.ferragem).toBe('Dobradiças com amortecedor - HAFELE; Dobradiças para fecho toque - BLUM; Corrediças invisíveis com abertura total e amortecedor - HAFELE.');
    expect(s.puxador).toBe('Puxador Ken dourado matte; Puxador Sottile; Puxador fecho toque.');
    expect(s.observacao).toBe('INCLUSO: Perfil de LED; Nicho iluminado.');
    expect(s.semCadastro).toEqual(['ZZZ']);
  });

  it('limpa o nome do puxador', () => {
    expect(nomeDoPuxador('PUX.SORENTO GRANADO 320 DOURADO MATTE', CORES_DE_PARTIDA)).toBe('Puxador Sorento granado dourado matte');
    expect(nomeDoPuxador('Puxador Vert Usinado Ptas CIN', CORES_DE_PARTIDA)).toBe('Puxador usinado');
    expect(nomeDoPuxador('Painel MDP', CORES_DE_PARTIDA)).toBeNull();
    expect(textoDeFerragem([peca('66612', 'Articulador Duo Forte', 58)])).toBe('Articulador Duo Forte para basculante.');
  });

  it('confere o catálogo de cores', () => {
    expect(problemasDoCatalogo(CORES_DE_PARTIDA)).toEqual([]);
    expect(problemasDoCatalogo([...CORES_DE_PARTIDA, { ...CORES_DE_PARTIDA[0]!, nome: '' }, { codigo: 'x', nome: 'X', material: 'MDF', fabricante: '', hex: '#000000', ativa: true }])).toHaveLength(3);
  });
});

const ambiente = (id: string, nome: string, extra: Partial<Ambiente> = {}): Ambiente => ({ id, ordem: 1, nome, custoFabrica: 100, cor: '', puxador: '', ferragem: '', observacao: '', ativo: true, ...extra });

describe('importação no negócio', () => {
  const leitura = lerTxtDoPromob(TXT, 'COZINHA.txt');
  let n = 0;
  const ctx = { catalogo: CORES_DE_PARTIDA, novoId: () => `novo-${++n}` };

  it('substitui o ambiente de mesmo nome e mantém id, nome e textos revisados', () => {
    const r = importarLeituras([ambiente('a2', '01. Living'), ambiente('a1', '03. Cozinha', { cor: 'MDP Freijó.', ativo: false })], [leitura], ctx);
    expect(r.substituidos).toEqual(['03. Cozinha']);
    expect(r.novos).toEqual([]);
    const coz = r.ambientes.find((a) => a.id === 'a1');
    expect(coz).toMatchObject({ nome: '03. Cozinha', custoFabrica: 671.72, cor: 'MDP Freijó.', ativo: true });
    expect(coz?.ferragem).toBe('Dobradiças com amortecedor - HAFELE.');
    expect(r.ambientes.map((a) => [a.nome, a.ordem])).toEqual([['01. Living', 1], ['03. Cozinha', 2]]);
  });

  it('acrescenta o que é novo, com nome legível, e ignora arquivo sem peças', () => {
    const r = importarLeituras([ambiente('a2', '01. Living')], [{ ...leitura, ambiente: 'SALA DE TV' }, lerTxtDoPromob('', 'vazio.txt')], ctx);
    expect(r.novos).toEqual(['Sala de TV']);
    expect(r.ambientes.map((a) => a.nome)).toEqual(['01. Living', 'Sala de TV']);
    expect(r.ambientes[1]?.cor).toBe('MDP Cinamomo.');
  });

  it('respeita a ordem mudada à mão: o novo entra no fim', () => {
    const atuais = [ambiente('a3', '03. Cozinha', { ordem: 1 }), ambiente('a1', '01. Living', { ordem: 2 })];
    expect(ordemFoiMudada(atuais)).toBe(true);
    const r = importarLeituras(atuais, [leitura, { ...leitura, ambiente: '02. JANTAR' }], ctx);
    expect(r.ambientes.map((a) => [a.nome, a.ordem])).toEqual([['03. Cozinha', 1], ['01. Living', 2], ['02. Jantar', 3]]);
  });

  it('move um ambiente para cima, para baixo ou para o fim e renumera', () => {
    const lista = [ambiente('a', 'A', { ordem: 1 }), ambiente('b', 'B', { ordem: 2 }), ambiente('c', 'C', { ordem: 3 })];
    const ids = (l: readonly Ambiente[]) => l.map((a) => `${a.id}${a.ordem}`).join(' ');
    expect(ids(reposicionarAmbiente(lista, 2, 0))).toBe('c1 a2 b3');
    expect(ids(reposicionarAmbiente(lista, 0, 1))).toBe('b1 a2 c3');
    expect(ids(reposicionarAmbiente(lista, 0, 2))).toBe('b1 c2 a3');
    expect(ids(reposicionarAmbiente(lista, 0, 3))).toBe('a1 b2 c3');
    expect(ids(reposicionarAmbiente(lista, -1, 0))).toBe('a1 b2 c3');
  });

  it('ao mover, refaz os números do começo dos nomes e mantém o resto', () => {
    const lista = [ambiente('a', '01. Living', { ordem: 1 }), ambiente('b', '02. Cozinha', { ordem: 2 }), ambiente('c', '03. Lavanderia', { ordem: 3 })];
    expect(reposicionarAmbiente(lista, 2, 0).map((a) => a.nome)).toEqual(['01. Lavanderia', '02. Living', '03. Cozinha']);
    expect(reposicionarAmbiente(lista, 2, 0).map((a) => chaveDoAmbiente(a.nome))).toEqual(['lavanderia', 'living', 'cozinha']);
    const semNumero = [ambiente('a', 'Living', { ordem: 1 }), ambiente('b', 'Cozinha', { ordem: 2 })];
    expect(reposicionarAmbiente(semNumero, 1, 0).map((a) => a.nome)).toEqual(['Cozinha', 'Living']);
    expect(renumerarNomes([ambiente('a', 'Despensa'), ambiente('b', '1) Sala')]).map((a) => a.nome)).toEqual(['1) Despensa', '2) Sala']);
    expect(reposicionarAmbiente([ambiente('a', '1 COZINHA'), ambiente('b', '2 SALA')], 1, 0).map((a) => a.nome)).toEqual(['1 SALA', '2 COZINHA']);
    expect(reposicionarAmbiente([ambiente('a', '01_Closet'), ambiente('b', '02_Suite')], 0, 1).map((a) => a.nome)).toEqual(['01_Suite', '02_Closet']);
    expect(renumerarNomes([ambiente('a', '3D Studio')]).map((a) => a.nome)).toEqual(['3D Studio']);
    expect(ordemFoiMudada(reposicionarAmbiente(lista, 2, 0))).toBe(false);
  });

  it('reconhece o mesmo ambiente sem número, acento ou maiúsculas', () => {
    expect(chaveDoAmbiente('07. Suíte Master')).toBe(chaveDoAmbiente('SUITE MASTER'));
    expect(nomeLegivel('BH CLARA')).toBe('BH Clara');
    expect(nomeLegivel('Já Legível')).toBe('Já Legível');
  });
});

describe('chegar em R$', () => {
  it('acha o desconto que leva a tabela ao valor, com duas casas', () => {
    expect(descontoParaChegarEm(100000, 85000)).toBe(15);
    expect(descontoParaChegarEm(436896.46, 400000)).toBe(8.44);
    expect(descontoParaChegarEm(1000, 1200)).toBeNull();
    expect(descontoParaChegarEm(0, 10)).toBeNull();
  });
});

describe('amostras de cor no orçamento', () => {
  it('acha as cores do catálogo no texto, sem ligar para acento e na ordem do texto', () => {
    const achadas = amostrasNoTexto('MDP Off White e Macadamia; frentes em Cinamomo', CORES_DE_PARTIDA);
    expect(achadas.map((c) => c.codigo)).toEqual(['OFW', 'MAC', 'CIN']);
  });
  it('não confunde pedaço de palavra com cor', () => {
    expect(amostrasNoTexto('Brancoso', CORES_DE_PARTIDA)).toEqual([]);
  });
});
