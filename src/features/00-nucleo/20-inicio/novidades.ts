/**
 * DMC:    FTT-00-40-40-200A
 * Título: Núcleo › Início › Notificações de atualização do app (o que mudou em cada versão)
 * BREX:   FTT-00-00-00-022A
 *
 * Cada entrega nova ganha um item no topo. A tela marca como "nova" a atualização
 * que o usuário ainda não viu neste navegador.
 */

export interface Novidade {
  readonly id: string;
  readonly data: string; // AAAA-MM-DD
  readonly titulo: string;
  readonly itens: readonly string[];
}

export const NOVIDADES: readonly Novidade[] = [
  {
    id: '2026-12-10-diretoria-indica',
    data: '2026-12-10',
    titulo: 'Diretoria em "Quem indicou"',
    itens: [
      'No novo lead, em Quem trouxe o contato › Indicação, a lista Quem indicou tem a opção Diretoria (sem comissão)',
    ],
  },
  {
    id: '2026-12-09-operacao',
    data: '2026-12-09',
    titulo: 'Pós-venda agora se chama Operação',
    itens: [
      'O funil que começa na assinatura do contrato (fábrica, frete, entrega, montagem) passou a se chamar Operação no menu e nas telas',
      'Pós-venda fica para o acompanhamento depois da entrega',
      'Links antigos continuam abrindo a mesma tela',
    ],
  },
  {
    id: '2026-12-07-funil-pos-venda',
    data: '2026-12-07',
    titulo: 'Funil da operação no mesmo desenho do funil comercial',
    itens: [
      'Mesmas colunas, cartões, filtros de pessoas, Kanban ou Tabela e "Para fazer hoje"',
      'Arraste a obra entre as etapas: anda uma etapa por vez e a coluna avisa quando a regra barra',
      'Botão do próximo passo em cada cartão e aviso de obra parada pelo prazo de cada etapa',
    ],
  },
  {
    id: '2026-12-06-pos-venda-exemplo',
    data: '2026-12-06',
    titulo: 'Operação e financeiro: telas de exemplo para conferir',
    itens: [
      'Funil da operação com 11 etapas, da entrada paga ao pós-obra, incluindo implantação na fábrica e frete',
      'Ficha da obra: pedidos à fábrica, entrada contra custo de fábrica, saldo do cliente na fábrica, frete, montagem por ambiente e termo de entrega pelo celular',
      'Montadores por equipe e Saldo na fábrica, com transferência entre clientes só com a diretoria',
      'Contas a receber, Contas a pagar (vencimentos no dia 5) e Caixa do mês, com PDF para lançar no Conta Azul',
      'São só exemplos com dados fictícios: nada é gravado até você aprovar a experiência',
    ],
  },
  {
    id: '2026-12-06-retorno-do-teste',
    data: '2026-12-06',
    titulo: 'Lead completo, endereço por CEP e desconto exato',
    itens: [
      'No novo lead, "Completar cadastro agora" abre CPF ou CNPJ, e-mail e endereços, para quem já tem os dados na hora',
      'O novo lead tem uma observação livre (ex.: quem indicou), que aparece no histórico do negócio',
      'Endereço em partes: digite o CEP e a rua, o bairro e a cidade se preenchem sozinhos; o contrato continua com o endereço completo',
      'Desconto digitado em reais fica exato, sem diferença de centavos; o % aparece arredondado e decide a alçada',
      'Pagamento fora do padrão (mais vezes sem juros, entrada menor que a fábrica ou em mais de 4x) pode ser montado na mesa e vai para a aprovação da gerência ou da diretoria',
    ],
  },
  {
    id: '2026-12-04-ordem-dos-ambientes',
    data: '2026-12-04',
    titulo: 'Ordem dos ambientes na mesa',
    itens: [
      'Na mesa, as setas ao lado de cada ambiente sobem ou descem o ambiente; no computador também dá para arrastar',
      'O orçamento em PDF e o contrato seguem a ordem escolhida',
      'Ao importar de novo do Promob, a ordem que você montou continua e o ambiente novo entra no fim',
    ],
  },
  {
    id: '2026-12-04-desconto-por-valor',
    data: '2026-12-04',
    titulo: 'Desconto pelo % ou pelo valor',
    itens: [
      'Campos de valor mostram os centavos sempre, como no app do banco: digite 400000 e aparece 4.000,00',
      'Na mesa, o desconto muda pela barra, pelo campo de % ou pelo campo em reais; os três andam juntos',
      'Pelo valor em reais, o % fica arredondado para baixo em duas casas, para nunca passar da alçada',
    ],
  },
  {
    id: '2026-12-04-mesa-mascaras',
    data: '2026-12-04',
    titulo: 'Mesa mais limpa e campos formatados',
    itens: [
      'Na mesa, o olho ao lado de "Ambientes · R0" esconde as descrições e deixa só o nome de cada ambiente (o navegador lembra a escolha)',
      'Campos de valor mostram R$ e o separador de milhar enquanto você digita (Chegar em, entrada, custo de item, investimento, volume no cartão)',
      'CPF e CNPJ se formatam sozinhos no cliente, no especificador e na conta bancária; o telefone do novo login também',
      'O aviso "Gravando…" aparece embaixo, flutuando, sem empurrar a tela',
    ],
  },
  {
    id: '2026-12-04-equipe-login',
    data: '2026-12-04',
    titulo: 'Equipe ligada aos logins',
    itens: [
      'Ao criar o login de vendedor(a), projetista ou gerente de projetos, a diretoria escolhe o cadastro da equipe que a pessoa ocupa (o nome e o e-mail vêm preenchidos)',
      'Sem escolha, o sistema acha o cadastro pelo e-mail ou pelo nome, sem acento; só cria um novo se não achar',
      'Em Usuários e acessos, o botão "Cadastro" liga ou troca o cadastro de quem já tem login',
      'Em Especificadores e equipe, vendedores e projetistas mostram se têm login; cadastro novo ali é só de arquiteto e indicador',
      'Nova aba Gerentes em Especificadores e equipe, com a gerente comercial e a gerente de projetos ligadas aos logins (a gerente de projetos segue também entre os projetistas)',
      'O projetista passa a ver só os negócios que a gerente de projetos passou para ele, com os clientes desses negócios; quem distribui a fila é a gestão',
    ],
  },
  {
    id: '2026-12-03-senhas',
    data: '2026-12-03',
    titulo: 'Senhas da equipe',
    itens: [
      'Ao criar um login, a diretoria pode digitar a senha inicial (pelo menos 6 caracteres) ou deixar o sistema gerar uma',
      'Em Usuários e acessos, "Alterar senha" define uma senha nova para qualquer pessoa, com a opção de pedir a troca no próximo acesso',
      'Clicando no seu nome no topo, Minha conta mostra os seus dados e troca a sua própria senha',
      'O perfil Supervisão técnica passa a se chamar Gerente de projetos',
    ],
  },
  {
    id: '2026-12-03-versoes',
    data: '2026-12-03',
    titulo: 'Versões apresentadas e cores do Promob',
    itens: [
      'Na mesa, "Marcar R0 como apresentada" guarda a foto da versão; a próxima importação abre a R1',
      'Importar de novo antes de apresentar continua na mesma versão',
      'O histórico das versões apresentadas aparece abaixo dos ambientes',
      'Nova tela Cores do Promob: código, nome, material, fabricante e amostra de cada cor',
      'Orçamento em PDF com modo detalhado ou compacto e amostra da cor',
      'Ambientes da mesa: o lápis abre a revisão do nome e dos quatro textos',
    ],
  },
  {
    id: '2026-12-03-leveza',
    data: '2026-12-03',
    titulo: 'App mais leve e com movimento',
    itens: [
      'A primeira tela abre com cerca de 80% menos dados: cada página é baixada só quando é aberta',
      'Listas longas (clientes, histórico, orçamentos, colunas do funil) mostram o começo e carregam o resto ao rolar',
      'O comercial passa a ler todos os registros do banco, em páginas (antes parava em 1000 por tabela)',
      'As páginas entram subindo, com os blocos aparecendo em sequência, e a rolagem do mouse ficou suave',
      'Quem prefere menos movimento no sistema operacional vê tudo sem animação',
    ],
  },
  {
    id: '2026-12-03-promob',
    data: '2026-12-03',
    titulo: 'Importação do Promob peça por peça',
    itens: [
      'Na mesa, "Arquivos do Promob" aceita vários .txt ou PDF de uma vez, um por ambiente; dá para arrastar e soltar',
      'Só os ambientes que vieram são trocados; os textos já revisados ficam',
      'Cor, puxador, ferragem e "incluso" vêm sugeridos a partir das peças, e a soma é conferida com o total do arquivo',
      '"Chegar em" calcula o desconto para o valor que o cliente aceita',
      'A primeira versão do projeto agora é a R0, como no orçamento da loja',
    ],
  },
  {
    id: '2026-12-03-fila',
    data: '2026-12-03',
    titulo: 'Fila de orçamentos e briefing',
    itens: [
      'Na página do negócio, o botão "Pedir orçamento" manda o pedido para a fila do projeto',
      'Comercial › Fila de orçamentos: pegar para si, passar a outra projetista e acompanhar o prazo do cliente',
      'Briefing do cliente com perguntas gerais e por ambiente, que salva sozinho a cada resposta',
      'A gestão de projetos muda as perguntas do briefing sem depender de programador',
    ],
  },
  {
    id: '2026-12-03-usuarios',
    data: '2026-12-03',
    titulo: 'Logins da equipe e permissões',
    itens: [
      'A diretoria cria os logins em Configurações › Usuários e acessos',
      'Quem entra com senha provisória cria a própria senha no primeiro acesso',
      'A diretoria escolhe o que cada perfil vê e edita; telas só de consulta avisam e travam os botões',
    ],
  },
  {
    id: '2026-12-03-login',
    data: '2026-12-03',
    titulo: 'Nova tela de login',
    itens: ['Abertura com o logo animado', 'Botão de olho para ver a senha enquanto digita'],
  },
  {
    id: '2026-12-03-tema',
    data: '2026-12-03',
    titulo: 'Tema escuro e escala da tela',
    itens: ['Botão no canto inferior direito: deixe o mouse em cima por 1,5 s para abrir', 'Tema claro ou escuro, com o azul da marca', 'Escala da tela em 75%, 100% ou 150%'],
  },
  {
    id: '2026-12-03-inicio',
    data: '2026-12-03',
    titulo: 'Tela inicial com gadgets',
    itens: ['Relógio e calendário com feriados nacionais, de MS e de Campo Grande', 'Dicas de uso que se alternam', 'Mural de avisos da diretoria', 'Estas notificações de atualização'],
  },
  {
    id: '2026-12-03-visual',
    data: '2026-12-03',
    titulo: 'Novo visual e menu em sanfona',
    itens: ['Áreas agrupadas em Comercial, Operação, Financeiro e Configurações', 'As opções de cada área surgem ao passar o mouse', 'Estilo com volume macio: cartões, botões e colunas do funil em tons pastel'],
  },
  {
    id: '2026-12-02-banco',
    data: '2026-12-02',
    titulo: 'Comercial gravando no banco',
    itens: ['Cada mudança no funil, na agenda e nos cadastros fica salva', 'Permissões por perfil valem também no banco'],
  },
  {
    id: '2026-12-02-gestao',
    data: '2026-12-02',
    titulo: 'Rotina, painéis e regras do comercial',
    itens: ['Rotina & Tarefas com a fila do dia', 'Painéis de gestão por etapa e por vendedor(a)', 'Regras & Automações em um só lugar com os Parâmetros'],
  },
  {
    id: '2026-12-02-comercial',
    data: '2026-12-02',
    titulo: 'Comercial completo',
    itens: ['Funil de 9 etapas com agendamentos por status', 'Mesa de negociação, aprovação de desconto, contrato e orçamento', 'Comissões e RT dos arquitetos'],
  },
];

/** Quantas atualizações vieram depois da última que o usuário viu. */
export function naoVistas(lista: readonly Novidade[], ultimaVista: string | null): number {
  if (!ultimaVista) return lista.length;
  const i = lista.findIndex((n) => n.id === ultimaVista);
  return i === -1 ? lista.length : i;
}
