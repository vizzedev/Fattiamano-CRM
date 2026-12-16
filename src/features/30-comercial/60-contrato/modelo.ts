/**
 * DMC:    FTT-30-60-00-200A
 * Título: Comercial › Contrato › Modelo do contrato de compra e venda (cláusulas)
 * BREX:   FTT-00-00-00-022A
 */
/* Texto transcrito do contrato modelo da loja (02/12/2026). Trechos entre ** saem em negrito. */
import type { Cliente, Empresa, Prazos } from '../00-base/schemas';

export interface DadosContrato {
  readonly numero: string;
  readonly dataExtenso: string; // "28 de novembro de 2026"
  readonly cliente: Cliente;
  readonly empresa: Empresa;
  readonly prazos: Prazos;
  readonly valorTotal: string; // "R$ 285.511,84 (duzentos ... centavos)"
  readonly formaPagamento: readonly string[];
}

export interface Clausula {
  readonly numero: string;
  readonly texto: string;
  readonly itens?: readonly string[] | undefined;
}

export interface Secao {
  readonly titulo: string;
  readonly clausulas: readonly Clausula[];
}

const extenso = (n: number): string => {
  const nomes: Readonly<Record<number, string>> = { 7: 'sete', 10: 'dez', 40: 'quarenta', 45: 'quarenta e cinco', 60: 'sessenta', 90: 'noventa' };
  return nomes[n] ? `${n} (${nomes[n]})` : String(n);
};

function partes(d: DadosContrato): string {
  const c = d.cliente;
  const pessoa = c.tipoPessoa === 'pf' ? `pessoa física, portador(a) do CPF **${c.documento}**` : `pessoa jurídica, inscrita no CNPJ **${c.documento}**`;
  return `Comparecem a este encontro de vontades, na data de ${d.dataExtenso}, as partes qualificadas, como **COMPRADOR(A) ${c.nome.toUpperCase()}**, ${pessoa}, endereço ${c.endereco}, telefone: ${c.telefone}, e-mail: ${c.email} e na Condição de **VENDEDORA ${d.empresa.razaoSocial.toUpperCase()}**, pessoa jurídica de direito privado, inscrita no CNPJ sob o nº ${d.empresa.cnpj}, com sede na ${d.empresa.endereco}.`;
}

function fornecimento(d: DadosContrato): Clausula[] {
  const p = d.prazos;
  return [
    { numero: '2.1', texto: `Os móveis e produtos objeto deste contrato serão entregues e montados no seguinte endereço: **${d.cliente.enderecoObra}**.` },
    { numero: '2.2', texto: 'A descrição dos móveis/produtos consta de forma detalhada no anexo 01 deste contrato, de onde se extrai as especificações do produto, acessórios, cores, lacas, espessuras, ferragens e matéria-prima.' },
    { numero: '2.3', texto: `O valor total da negociação é **${d.valorTotal}**, que será pago da seguinte forma:`, itens: d.formaPagamento },
    { numero: '2.4', texto: `O prazo de entrega das mercadorias nesta Cidade é de **${extenso(p.entregaDias)} dias corridos**, computado após conferências finais e envio do pedido para fabricação;` },
    { numero: '2.5', texto: `No caso de assistência técnica durante a montagem, tais como peças com cortes imprecisos da fábrica, cores diferentes da contratada, peças faltando, entre outros, fica o COMPRADOR ciente de que será necessário acionar a assistência técnica do fabricante, caso em que será renovado o prazo de **${extenso(p.entregaDias)} dias corridos** para entrega do novo produto, a contar da renovação do pedido junto ao fabricante;` },
    { numero: '2.6', texto: `Por se tratar de mercadorias oriundas da cidade de ${d.empresa.origemFabrica}, estão elas sujeitas a avarias durante o transporte e caso isso venha a ocorrer será de imediato providenciada a substituição da peça ou componentes avariados, ficando ciente o COMPRADOR de que haverá novo prazo para solução do problema, o qual é de **${extenso(p.avariaDias)} dias corridos** a contar do envio do novo pedido ao fabricante;` },
    { numero: '2.7', texto: 'A VENDEDORA não se responsabiliza por eventuais atrasos decorrentes de força maior ou evento fortuito, tais como ausência de matéria-prima, greves no setor de transporte e ou de produção, desastres naturais, dentre outros semelhantes;' },
    { numero: '2.8', texto: 'A VENDEDORA obriga-se a observar e a cumprir, rigorosamente, o cronograma estabelecido na presente transação, desde que o cliente cumpra todas as obrigações acima assumidas e que não ocorram eventos decorrentes de força maior ou caso fortuito, conforme descritos acima;' },
    { numero: '2.9', texto: 'Os objetos de decoração, eletrodomésticos em geral, cadeiras, espelhos e afins, bem como tampos de granito, inox ou vidro (acessórios) constantes do projeto final dos móveis objeto deste contrato são apenas ilustrações e não fazem parte da negociação representada neste contrato e discriminada no anexo 1; as fotos, impressões em papel e imagens em geral que compõem o projeto poderão sofrer alteração de tonalidade em comparação ao produto e amostras, devendo o COMPRADOR se atentar a isso no momento da escolha das cores que irão compor o seu móvel e acessórios;' },
    { numero: '2.10', texto: 'Não é permitido ao COMPRADOR solicitar mão de obra dos funcionários da VENDEDORA para prestar ou executar quaisquer serviços descritos acima, BEM COMO INSTALAR ELETRODOMÉSTICOS EM GERAL, ficando a VENDEDORA isenta da responsabilidade por quaisquer danos que possam ocorrer nestes casos, em caso de não observação desta vedação;' },
    { numero: '2.11', texto: 'Caso o COMPRADOR desista da compra após comprovadamente efetivados os pedidos dos móveis junto à fábrica, e não seja possível o cancelamento do referido pedido, tal fato implicará no pagamento dos valores de forma integral. Mesmo que seja possível o cancelamento do pedido junto à Fábrica, fica o COMPRADOR sujeito a pagar, a título de perdas e danos, multa de 10% sobre o valor de venda descrito neste contrato;' },
    { numero: '2.12', texto: 'O inadimplemento dos valores descritos neste Contrato, ainda que parcial, isenta a VENDEDORA da obrigação de entregar os produtos comprados até que ocorra a regularização dos pagamentos;' },
    { numero: '2.13', texto: 'Caso a VENDEDORA necessite socorrer-se do Poder Judiciário para compelir o COMPRADOR a honrar o compromisso ora firmado, ficará a cargo do COMPRADOR a obrigação de pagar as custas judiciais, os honorários advocatícios de 20% (vinte por cento) sobre o valor do contrato, além das despesas de locomoção e estadia que os representantes da VENDEDORA venham a efetuar em decorrência do inadimplemento;' },
  ];
}

function montagem(d: DadosContrato): Clausula[] {
  const p = d.prazos;
  return [
    { numero: '4.1', texto: 'Para a elaboração do projeto final, coleta e conferência das medidas definitivas, liberação dos pedidos e início da montagem dos móveis é necessário que:', itens: ['O IMÓVEL ESTEJA LIMPO E DESOCUPADO;', 'OS PISOS E REVESTIMENTOS ESTEJAM ASSENTADOS;', 'AS BANCADAS E OS ACESSÓRIOS INSTALADOS;', 'AS PORTAS E JANELAS INSTALADAS COM BATENTES E GUARNIÇÕES;', 'PONTOS HIDRÁULICOS, E ELÉTRICOS, GÁS, ETC. INSTALADOS E DISPONÍVEIS PARA USO;', 'PONTOS DE AR-CONDICIONADO INSTALADOS OU AO MENOS PRÉ-DEFINIDOS E DEVIDAMENTE DEMARCADOS;', 'BASES DE ALVENARIA, FORROS, GESSOS EM GERAL, DIVISÓRIAS, SE HOUVER;', 'PRIMEIRA DEMÃO DE PINTURA FINALIZADA;'] },
    { numero: '4.2', texto: 'Balcões de granito, mármore ou inox devem ser fixados nas paredes ou com uso de cantoneiras, jamais devem ser apoiados nos móveis planejados, sob pena de perda de garantia;' },
    { numero: '4.3', texto: 'Em caso de a obra não estar apta para conferência de medidas ou se não houver ligação de energia disponível na data de início da montagem uma nova data será marcada para início da montagem, de acordo com o cronograma da VENDEDORA;' },
    { numero: '4.4', texto: 'A VENDEDORA não se responsabiliza por serviços executados por terceiros, mesmo que de boa-fé, os quais impliquem imperfeições na obra e que acarretem falta de ajuste dos móveis, tais como desníveis de paredes, pisos, bases de alvenaria, erros na execução de tampos em granitos e mármores, vazamentos de água e esgoto, retirada de móveis antigos, etc.;' },
    { numero: '4.5', texto: 'Não será iniciada a montagem se por alguma razão a obra não oferecer essas condições mínimas estabelecidas, bem como se no local estiverem outras equipes de outros fornecedores que impeçam o início da montagem;' },
    { numero: '4.6', texto: 'Diante de quaisquer dúvidas por parte do COMPRADOR acerca da montagem deverá ele se dirigir à VENDEDORA, na pessoa do consultor/vendedor que lhe atendeu, não devendo buscar tais informações junto aos prestadores de serviços de montagem;' },
    { numero: '4.7', texto: 'O fato de a obra não estar liberada para montagem por falta de habite-se, porque a construtora não liberou chaves, o inquilino ou antigo proprietário não desocupou o imóvel, as reformas em andamento ou ajustes técnicos na obra não oferecem condições para montagem, viagem do COMPRADOR, falta de elevador para obras, entre outros semelhantes são exemplos que configuram motivos alheios à vontade da VENDEDORA e que impediriam a montagem;' },
    { numero: '4.8', texto: 'A remoção de gessos, divisórias e rodapés não é responsabilidade da VENDEDORA e caso não tenha sido providenciado configura-se fato alheio à vontade da VENDEDORA para início da montagem;' },
    { numero: '4.9', texto: `O prazo para início da montagem é de **${extenso(p.inicioMontagemDiasUteis)} dias úteis** após a entrega dos móveis nesta cidade; O prazo para encerramento da montagem dos móveis é de até **${extenso(p.conclusaoMontagemDias)} dias corridos** após o início dos trabalhos;` },
    { numero: '4.10', texto: 'Fica o COMPRADOR ciente de que durante o processo de montagem dos móveis poderão ocorrer eventuais REDIMENSIONAMENTOS (cortes horizontais ou verticais) nos módulos inferiores e/ou superiores em decorrência da necessidade de ajustes nas áreas em questão, os quais serão realizados pela VENDEDORA;' },
    { numero: '4.11', texto: 'Na instalação dos móveis planejados poderão sobrar algumas peças, as quais serão recolhidas ao término da montagem pela VENDEDORA. Tal fato ocorre em razão dos possíveis ajustes na profundidade, altura e largura dos móveis, em vigas, colunas, vistas e fechamentos;' },
    { numero: '4.12', texto: 'O projeto em questão não inclui instalações de qualquer natureza, exceto a instalação do móvel em si (excluem-se, pois, a colocação de tomadas, encanamentos, coifas, eletroeletrônicos, granitos ou qualquer outro produto que não faça parte do projeto);' },
  ];
}

const VENDEDORA: readonly Clausula[] = [
  { numero: '5.1', texto: 'Atender aos prazos convencionados para entrega e montagem dos móveis, bem como prestar assistência técnica conforme condições de garantia especificadas neste contrato;' },
  { numero: '5.2', texto: 'Executar a montagem dos móveis, dentro da melhor técnica e zelo, obedecendo rigorosamente aos parâmetros de montagem e segurança estabelecidos pelo fabricante;' },
  { numero: '5.3', texto: 'Ocorrendo a prorrogação involuntária do início do prazo de montagem, decorrente de caso fortuito ou força maior, notificar o COMPRADOR, inclusive por telefone, whatsapp, e-mail, etc.;' },
  { numero: '5.4', texto: 'O VENDEDOR é responsável por retirar do ambiente restos de móveis e pó, bem como cola e demais resíduos decorrentes da montagem dos móveis planejados. Outras espécies de limpeza específicas ficam por conta do COMPRADOR.' },
  { numero: '5.5', texto: 'Ao final da montagem fazer um check-list, bem como entregar o termo de garantia e manual/instruções de conservação dos móveis;' },
];

const COMPRADOR: readonly Clausula[] = [
  { numero: '6.1', texto: 'O COMPRADOR deverá entregar à VENDEDORA todas as plantas técnicas de sua obra, com a indicação dos pontos de passagem de dutos de instalação dos pontos hidráulicos, elétricos e de gás, entre outros existentes na obra. Caso o COMPRADOR não possua as plantas técnicas a VENDEDORA não se responsabiliza por eventuais danos causados por falta de informação;' },
  { numero: '6.2', texto: 'Providenciar a instalação dos pontos elétricos que serão utilizados para iluminação dos móveis, bases de alvenaria e quaisquer outras modificações que tenham sido combinadas para a perfeita instalação dos móveis e que estejam especificadas no projeto;' },
  { numero: '6.3', texto: 'No caso do ambiente no qual serão instalados os bens adquiridos estar localizado em pavimento superior ao solo e se tornando impossível de tal ambiente ser acessado por escadas internas e/ou elevadores, a sua colocação através de içamento por cordas (ou similares) será de inteira responsabilidade do COMPRADOR que isenta, integralmente, a VENDEDORA de tal atividade. Nesses casos somente será efetivada a montagem e instalação dos bens adquiridos após a colocação do material no local específico;' },
  { numero: '6.4', texto: 'A remoção de mobiliário antigo já existente no local fica sob a responsabilidade do COMPRADOR e deve ser feita antes da data agendada para a instalação do novo mobiliário. Caso não estejam removidos, impossibilitando a montagem dos móveis objeto deste contrato a VENDEDORA marcará nova data para a montagem, após o aviso do COMPRADOR de que foram efetivadas as remoções necessárias;' },
  { numero: '6.5', texto: 'O COMPRADOR se compromete a deixar os locais da instalação completamente livres de móveis ou qualquer outra instalação ou equipamentos que prejudiquem a instalação. Caso ocorra a necessidade de se deslocar, recolocar ou redimensionar pias ou balcões ou qualquer outro equipamento anteriormente existente, independentemente do tipo de apoio, tal serviço e seu custo será de exclusiva responsabilidade do COMPRADOR;' },
  { numero: '6.6', texto: 'O COMPRADOR fica ciente de que a instalação pode gerar barulho e poeira, motivo pelo qual é recomendado que os ambientes não estejam habitados por pessoas, sobretudo crianças, mulheres grávidas e adultos alérgicos a pó ou sensíveis a tais situações;' },
  { numero: '6.7', texto: 'Caso a entrega do mobiliário não seja feita em decorrência de reformas não concluídas, imóvel não entregue, não colocação dos pontos de água, luz, gás, alvarás, aprovação de projetos arquitetônicos, de responsabilidade do COMPRADOR, ausência de pessoa autorizada para receber os bens adquiridos, ou problema similar, que não seja da responsabilidade da VENDEDORA, todo mobiliário será enviado para o depósito, aguardando providências por parte do COMPRADOR;' },
  { numero: '6.8', texto: 'Os pontos elétricos que serão utilizados para iluminação/automação dos móveis objeto deste contrato deverão estar prontos para conexão, sendo tal providência de responsabilidade do COMPRADOR;' },
];

export const GARANTIA: readonly (readonly [string, string, string, string])[] = [
  ['Montagem/Regulagem', '90 dias', '90 dias', 'Loja'], ['Projetos/Manutenção', '90 dias', '90 dias', 'Loja'],
  ['Módulos BP*', '90 dias', '10 anos', 'Fábrica'], ['Puxadores', '90 dias', '1 ano', 'Fábrica'], ['Dobradiças', '90 dias', '1 ano', 'Fábrica'],
  ['Corrediças', '90 dias', '01 ano', 'Fábrica'], ['Aramados', '90 dias', '01 ano', 'Fábrica'], ['Portas de vidro', '90 dias', '01 ano', 'Fábrica'],
  ['Iluminação', '90 dias', '180 dias', 'Loja'],
];
export const NOTA_GARANTIA = '*Compreende-se como módulo BP: caixas, frentes, painéis, rodapés, molduras e demais itens produzidos pela fábrica.';

function garantia(d: DadosContrato): Clausula[] {
  const f = d.empresa.fabrica.toUpperCase();
  return [
    { numero: '7.1', texto: 'A garantia perderá sua validade nas seguintes condições:', itens: ['Se o produto tiver contato com água;', 'Danos causados por agentes da natureza (enchentes, terremotos, raios, etc.);', 'Defeitos decorrentes do desgaste natural ou por negligência do comprador;', `Se o produto for alterado, removido, ajustado ou consertado por pessoa não credenciada pela ${f} e pela VENDEDORA;`, 'Danos causados por acidentes (quedas, batidas, incêndios, inundações, etc.) ou mal uso, vazamentos hidráulicos, umidade das paredes e/ou contato direto e recorrente com água;', 'Uso inadequado de produtos de limpeza abrasivos ou que de qualquer modo possa danificar o móvel e/ou ferragens e acessórios;', 'Defeitos decorrentes de uso do produto fora das aplicações domésticas regulares para as quais foi projetado;', 'Danos causados por infestações de pragas, tais como cupins, etc.'] },
    { numero: '7.2', texto: `Os produtos ${d.empresa.fabrica}, no caso os módulos, possuem garantia de 10 (dez) anos a partir da data de instalação, sendo esta garantia conferida pela própria Fábrica. Esta garantia está sujeita ao cumprimento das condições relacionadas no item 7.1 logo acima.` },
    { numero: '7.3', texto: 'Cabem ainda as seguintes especificações sobre a garantia:' },
    { numero: '7.4', texto: 'Nos casos em que seja necessária a assistência técnica durante o período de garantia em locais nos quais a VENDEDORA não possua loja essa se responsabilizará pelas despesas de transporte e alimentação do técnico indicado para solucionar a assistência;' },
  ];
}

function avencas(d: DadosContrato): Clausula[] {
  return [
    { numero: '8.1', texto: 'O COMPRADOR desde já autoriza a VENDEDORA a ceder o crédito das parcelas referentes a este contrato a qualquer agente financeiro. O atraso do pagamento destas parcelas sujeitará o COMPRADOR ao pagamento de multa de 10% sobre o valor devido, juros de mora de 01% ao mês, pro rata e capitalizados e correção monetária pelo índice IGPM-FGV;' },
    { numero: '8.2', texto: 'As partes convencionam expressamente que o presente Contrato de Compra e Venda, por preencher os requisitos do artigo 784, III (antigo art. 585, II), do Código de Processo Civil, apresenta-se exequível para todos os efeitos Judiciais;' },
    { numero: '8.3', texto: 'As partes firmam o presente instrumento, por si e seus herdeiros, para o fiel cumprimento do mesmo, em todas as suas cláusulas;' },
    { numero: '8.4', texto: `As partes elegem o foro da Comarca de ${d.empresa.foro} para decidir qualquer descumprimento das cláusulas ora pactuadas, em detrimento de qualquer outro por mais privilegiado que possa ser;` },
    { numero: '8.5', texto: 'E, por estarem assim justos e contratados, firmam o presente Contrato em 02 (duas) vias de igual teor e forma, na presença de 02 (duas) testemunhas instrumentais.' },
  ];
}

export function montarContrato(d: DadosContrato): Secao[] {
  return [
    { titulo: '01 - DAS PARTES', clausulas: [{ numero: '1.1', texto: partes(d) }] },
    { titulo: '02 - CONDIÇÕES GERAIS DE FORNECIMENTO / ENTREGA DOS MÓVEIS', clausulas: fornecimento(d) },
    { titulo: '03 - DAS ALTERAÇÕES DO PROJETO', clausulas: [{ numero: '3.1', texto: `As alterações do projeto, a pedido do COMPRADOR, que acarretarem alteração do valor deste contrato serão de responsabilidade dele, ficando claro que será renovado o prazo de **${extenso(d.prazos.entregaDias)} dias corridos** para entrega de produtos complementares, prazo este computado a partir do envio do novo pedido à Fábrica;` }] },
    { titulo: '04 - DA MONTAGEM', clausulas: montagem(d) },
    { titulo: '05 - DAS RESPONSABILIDADES DA VENDEDORA', clausulas: VENDEDORA },
    { titulo: '06 - DAS RESPONSABILIDADES DO COMPRADOR', clausulas: COMPRADOR },
    { titulo: '07 - DA GARANTIA', clausulas: garantia(d) },
    { titulo: '08 - DAS DEMAIS AVENÇAS', clausulas: avencas(d) },
  ];
}

/** Contrato original que o termo aditivo complementa (pedido de 15/12: termo curto, ligado pelo endereço da obra). */
export interface ContratoOriginal {
  readonly numero: string;
  readonly dataExtenso: string;
}

/**
 * Termo aditivo: partes, objeto (o que entra), valor e pagamento, prazos contados da assinatura do termo e
 * "demais cláusulas continuam valendo". O Anexo 01 do termo traz só os ambientes ou itens novos.
 */
export function montarAditivo(d: DadosContrato, original: ContratoOriginal): Secao[] {
  const p = d.prazos;
  return [
    { titulo: '01 - DAS PARTES', clausulas: [{ numero: '1.1', texto: partes(d) }] },
    {
      titulo: '02 - DO OBJETO',
      clausulas: [
        { numero: '2.1', texto: `O presente termo adita o **Contrato de Compra e Venda nº ${original.numero}**, firmado em ${original.dataExtenso}, para incluir os móveis e produtos descritos no anexo 01 deste termo, a serem entregues e montados no mesmo endereço: **${d.cliente.enderecoObra}**.` },
      ],
    },
    {
      titulo: '03 - DO VALOR E DA FORMA DE PAGAMENTO',
      clausulas: [{ numero: '3.1', texto: `O valor deste aditivo é **${d.valorTotal}**, que será pago da seguinte forma:`, itens: d.formaPagamento }],
    },
    {
      titulo: '04 - DOS PRAZOS',
      clausulas: [
        { numero: '4.1', texto: `O prazo de entrega dos itens deste aditivo é de **${extenso(p.entregaDias)} dias corridos**, computado após conferências finais e envio do pedido para fabricação, e a montagem segue os prazos e condições do contrato original.` },
      ],
    },
    {
      titulo: '05 - DAS DEMAIS CLÁUSULAS',
      clausulas: [
        { numero: '5.1', texto: `Permanecem inalteradas e em pleno vigor todas as demais cláusulas e condições do Contrato nº ${original.numero}, do qual este termo passa a fazer parte integrante, inclusive garantias, responsabilidades das partes e foro.` },
      ],
    },
  ];
}
