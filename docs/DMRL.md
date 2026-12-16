# DMRL — Plano de módulos

Lista dos módulos previstos. Módulo fora desta lista não é criado (BREX S2). Emissão atual: **001** (`v001`).

| DMC | Título | Arquivo | Status |
| --- | --- | --- | --- |
| FTT-00-00-00-022A | BREX computável — ESLint | brex/eslint.brex.js | nao-verificado |
| FTT-00-00-00-022B | BREX computável — configuração ESLint do projeto | eslint.config.js | nao-verificado |
| FTT-00-00-00-022C | BREX computável — fronteiras entre sistemas | brex/.dependency-cruiser.cjs | nao-verificado |
| FTT-00-00-00-022D | BREX computável — verificação de cabeçalhos DMC x DMRL | brex/check-dmc.ts | nao-verificado |
| FTT-00-00-00-100A | Núcleo › Tipos globais | src/types/global.d.ts | nao-verificado |
| FTT-00-00-10-200A | Núcleo › Configuração › Leitura da configuração pública | src/lib/config.ts | nao-verificado |
| FTT-00-00-10-300A | Núcleo › Configuração › Cliente Supabase | src/lib/supabase.ts | nao-verificado |
| FTT-00-10-00-000A | Núcleo › Design system › Interface pública | src/components/ui/index.ts | nao-verificado |
| FTT-00-10-00-400A | Núcleo › Design system › Tokens (manual de marca Fattiamano, tema escuro, escala e utilitários clay) | src/styles/tokens.css | nao-verificado |
| FTT-00-10-10-400A | Núcleo › Design system › Botão (pílula em clay) | src/components/ui/Botao.tsx | nao-verificado |
| FTT-00-10-20-400A | Núcleo › Design system › Campo de formulário (senha com botão de olho para mostrar) | src/components/ui/Campo.tsx | nao-verificado |
| FTT-00-00-70-200A | Núcleo › Utilidades › Máscaras de digitação (moeda, CPF/CNPJ, telefone) e leitura dos valores | src/lib/mascaras.ts | nao-verificado |
| FTT-00-00-70-300A | Núcleo › Utilidades › Campo com máscara controlado (mantém o cursor no lugar ao formatar) | src/lib/useMascara.ts | nao-verificado |
| FTT-00-00-70-310A | Núcleo › Utilidades › Número que conta até o valor (ao entrar na página e quando o valor muda) | src/lib/useContagem.ts | nao-verificado |
| FTT-00-00-70-700A | Núcleo › Utilidades › Testes das máscaras de digitação | src/lib/mascaras.test.ts | nao-verificado |
| FTT-00-10-70-400A | Núcleo › Design system › Campo de moeda (R$ com separador de milhar enquanto digita) | src/components/ui/CampoMoeda.tsx | nao-verificado |
| FTT-00-10-80-400A | Núcleo › Design system › Campos com máscara de CPF/CNPJ e telefone (para formulários lidos por FormData) | src/components/ui/CampoMascarado.tsx | nao-verificado |
| FTT-00-20-00-000A | Núcleo › Layout › Interface pública | src/features/00-nucleo/index.ts | nao-verificado |
| FTT-00-20-00-400A | Núcleo › Layout › Estrutura do app (menu lateral em mães e filhas, recolhível, e topo) | src/features/00-nucleo/10-layout/components/Estrutura.tsx | nao-verificado |
| FTT-00-20-10-400A | Núcleo › Layout › Página de área em construção | src/features/00-nucleo/10-layout/components/PaginaEmConstrucao.tsx | nao-verificado |
| FTT-00-20-20-400A | Núcleo › Início › Página inicial: relógio e calendário com avisos ao lado; dicas e atualizações em faixas inteiras | src/features/00-nucleo/20-inicio/components/PaginaInicio.tsx | nao-verificado |
| FTT-00-40-00-200A | Núcleo › Início › Feriados nacionais, de Mato Grosso do Sul e de Campo Grande | src/features/00-nucleo/20-inicio/feriados.ts | nao-verificado |
| FTT-00-40-00-700A | Núcleo › Início › Testes dos feriados e do calendário | src/features/00-nucleo/20-inicio/feriados.test.ts | nao-verificado |
| FTT-00-40-10-200A | Núcleo › Início › Grade do calendário do mês e data de hoje em Campo Grande | src/features/00-nucleo/20-inicio/calendario.ts | nao-verificado |
| FTT-00-40-10-400A | Núcleo › Início › Relógio de Campo Grande com a data e o próximo feriado | src/features/00-nucleo/20-inicio/components/Relogio.tsx | nao-verificado |
| FTT-00-40-11-400A | Núcleo › Início › Calendário do mês com feriados nacionais, de MS e de Campo Grande | src/features/00-nucleo/20-inicio/components/Calendario.tsx | nao-verificado |
| FTT-00-40-20-200A | Núcleo › Início › Dicas de uso que se alternam na tela inicial | src/features/00-nucleo/20-inicio/insights.ts | nao-verificado |
| FTT-00-40-20-400A | Núcleo › Início › Dicas de uso que se alternam (pausa com o mouse em cima) | src/features/00-nucleo/20-inicio/components/Insights.tsx | nao-verificado |
| FTT-00-40-30-300A | Núcleo › Início › Mural de avisos: leitura, publicação e arquivamento no Supabase | src/features/00-nucleo/20-inicio/avisos.ts | nao-verificado |
| FTT-00-40-30-400A | Núcleo › Início › Mural de avisos gerais (leitura para todos, publicação pela gestão) | src/features/00-nucleo/20-inicio/components/MuralAvisos.tsx | nao-verificado |
| FTT-00-50-00-300A | Núcleo › Avisos do sino › Leitura e marcação dos avisos pessoais no Supabase | src/features/00-nucleo/40-notificacoes/notificacoes.ts | nao-verificado |
| FTT-00-50-00-400A | Núcleo › Avisos do sino › Sino no topo com os avisos pessoais (convites e quem entrou em qual negócio) | src/features/00-nucleo/40-notificacoes/components/Sino.tsx | nao-verificado |
| FTT-00-40-30-600A | Núcleo › Início › Mural de avisos (tabela e permissões) | supabase/migrations/20261203000004_avisos.sql | nao-verificado |
| FTT-00-40-30-720A | Núcleo › Início › Testes de permissão do mural de avisos | supabase/testes/40_avisos.sql | nao-verificado |
| FTT-00-40-40-200A | Núcleo › Início › Notificações de atualização do app (o que mudou em cada versão) | src/features/00-nucleo/20-inicio/novidades.ts | nao-verificado |
| FTT-00-40-40-400A | Núcleo › Início › Notificações com as atualizações do app | src/features/00-nucleo/20-inicio/components/Novidades.tsx | nao-verificado |
| FTT-00-50-00-200A | Núcleo › Preferências › Tema (claro ou escuro) e escala da tela, lembrados no navegador | src/features/00-nucleo/30-preferencias/preferencias.ts | nao-verificado |
| FTT-00-50-00-700A | Núcleo › Preferências › Testes da leitura do tema e da escala | src/features/00-nucleo/30-preferencias/preferencias.test.ts | nao-verificado |
| FTT-00-50-10-400A | Núcleo › Preferências › Tema e escala: botão flutuante no computador, dentro do menu no celular | src/features/00-nucleo/30-preferencias/components/ControlesTela.tsx | nao-verificado |
| FTT-00-20-30-400A | Núcleo › Layout › Menu lateral em mães e filhas (sanfona aberta no clique: filhas surgem empurrando as outras áreas) | src/features/00-nucleo/10-layout/components/MenuMaes.tsx | nao-verificado |
| FTT-00-30-00-400A | Núcleo › App › Ponto de entrada | src/app/main.tsx | nao-verificado |
| FTT-00-30-10-400A | Núcleo › App › Rotas e controle de sessão | src/app/App.tsx | nao-verificado |
| FTT-10-00-00-000A | Identidade e acesso › Interface pública | src/features/10-acesso/index.ts | nao-verificado |
| FTT-10-10-00-100A | Identidade e acesso › Sessão › Tipos e schemas | src/features/10-acesso/10-sessao/schemas.ts | nao-verificado |
| FTT-10-10-00-200A | Identidade e acesso › Sessão › Regras de permissão e alçada | src/features/10-acesso/10-sessao/logic.ts | nao-verificado |
| FTT-10-10-00-300A | Identidade e acesso › Sessão › Acesso a dados (login e perfil) | src/features/10-acesso/10-sessao/api.ts | nao-verificado |
| FTT-10-10-10-300A | Identidade e acesso › Sessão › Hook da sessão atual | src/features/10-acesso/10-sessao/useSessao.ts | nao-verificado |
| FTT-10-10-00-400A | Identidade e acesso › Sessão › Tela de login (abertura com o logo animado) | src/features/10-acesso/10-sessao/components/TelaLogin.tsx | nao-verificado |
| FTT-10-10-00-600A | Identidade e acesso › Sessão › Perfis de usuário e permissões (RLS) | supabase/migrations/20261202000001_perfis.sql | nao-verificado |
| FTT-10-10-90-600A | Identidade e acesso › Sessão › Primeiro acesso da diretoria (modelo) | supabase/seed.sql | nao-verificado |
| FTT-10-10-00-700A | Identidade e acesso › Sessão › Testes das regras de permissão e alçada | src/features/10-acesso/10-sessao/logic.test.ts | nao-verificado |
| FTT-10-10-00-410A | Identidade e acesso › Sessão › Troca da senha provisória no primeiro acesso | src/features/10-acesso/10-sessao/components/TelaTrocarSenha.tsx | nao-verificado |
| FTT-10-10-00-420A | Identidade e acesso › Sessão › Minha conta (dados do login e troca da própria senha) | src/features/10-acesso/10-sessao/components/TelaMinhaConta.tsx | nao-verificado |
| FTT-10-20-00-200A | Identidade e acesso › Permissões › Recursos, matriz de partida e a regra "pode ver / pode editar" | src/features/10-acesso/20-permissoes/matriz.ts | nao-verificado |
| FTT-10-20-00-300A | Identidade e acesso › Permissões › Leitura e gravação da matriz no Supabase | src/features/10-acesso/20-permissoes/api.ts | nao-verificado |
| FTT-10-20-00-400A | Identidade e acesso › Permissões › Editor da matriz (perfil por perfil, recurso por recurso) | src/features/10-acesso/20-permissoes/components/MatrizPermissoes.tsx | nao-verificado |
| FTT-10-20-00-600A | Identidade e acesso › Usuários e permissões › Dados do login, troca de senha e matriz de ver/editar por perfil | supabase/migrations/20261203000005_usuarios_permissoes.sql | nao-verificado |
| FTT-10-20-00-700A | Identidade e acesso › Permissões › Testes da matriz (regra e igualdade com o banco) | src/features/10-acesso/20-permissoes/matriz.test.ts | nao-verificado |
| FTT-10-20-00-720A | Identidade e acesso › Usuários e permissões › Testes da matriz de permissões e da troca de senha | supabase/testes/50_usuarios_permissoes.sql | nao-verificado |
| FTT-10-30-00-300A | Identidade e acesso › Usuários › Chamadas à API de logins (servidor do app) e modo protótipo | src/features/10-acesso/30-usuarios/api.ts | nao-verificado |
| FTT-10-30-00-400A | Identidade e acesso › Usuários › Tela "Usuários e acessos" (só diretoria) | src/features/10-acesso/30-usuarios/components/TelaUsuarios.tsx | nao-verificado |
| FTT-10-30-00-410A | Identidade e acesso › Usuários › Formulário de novo login (senha digitada ou gerada) e cartão da senha | src/features/10-acesso/30-usuarios/components/FormNovoUsuario.tsx | nao-verificado |
| FTT-10-30-00-420A | Identidade e acesso › Usuários › Lista da equipe com perfil, senha, cadastro da equipe e desativação | src/features/10-acesso/30-usuarios/components/ListaUsuarios.tsx | nao-verificado |
| FTT-10-30-00-430A | Identidade e acesso › Usuários › Diretoria define a senha de alguém (digitada ou provisória) | src/features/10-acesso/30-usuarios/components/FormSenha.tsx | nao-verificado |
| FTT-10-30-00-700A | Identidade e acesso › Usuários › Testes da senha definida pela diretoria | src/features/10-acesso/30-usuarios/senha.test.ts | nao-verificado |
| FTT-10-30-00-500A | Identidade e acesso › Usuários › API do servidor para os logins da equipe (só diretoria) | server/usuarios.ts | nao-verificado |
| FTT-10-30-00-510A | Identidade e acesso › Usuários › Ligação do login ao cadastro da equipe (vendedores, projetistas e gerentes) | server/cadastro-equipe.ts | nao-verificado |
| FTT-10-30-00-710A | Identidade e acesso › Usuários › Testes da ligação do login ao cadastro da equipe | server/cadastro-equipe.test.ts | nao-verificado |
| FTT-10-30-00-440A | Identidade e acesso › Usuários › Papéis da pessoa na equipe (vendedor, projetista, gerentes), marcados na linha do login | src/features/10-acesso/30-usuarios/components/FormCadastroEquipe.tsx | nao-verificado |
| FTT-90-00-00-900A | Infraestrutura › Configuração do Vite | vite.config.ts | nao-verificado |
| FTT-90-10-00-500A | Infraestrutura › Servidor › Servidor web (estáticos, saúde, configuração e API de usuários) | server/index.ts | nao-verificado |
| FTT-90-10-00-900A | Infraestrutura › Imagem de produção (Coolify) | Dockerfile | nao-verificado |
| FTT-00-10-30-400A | Núcleo › Design system › Etiqueta e painel | src/components/ui/Etiqueta.tsx | nao-verificado |
| FTT-00-10-40-400A | Núcleo › Design system › Logo animado (o "F/" abre e a barra revela o nome) | src/components/ui/LogoAnimado.tsx | nao-verificado |
| FTT-00-10-50-400A | Núcleo › Design system › Logo do menu lateral (o nome se recolhe em "F/" e volta, com animação) | src/components/ui/LogoMenu.tsx | nao-verificado |
| FTT-30-00-20-400A | Comercial › Base › Abas da seção atual, ligação com o banco e avisos de dados | src/features/30-comercial/00-base/components/LayoutComercial.tsx | nao-verificado |
| FTT-30-00-20-410A | Comercial › Base › Modo "só ver" (matriz de permissões): trava os controles e avisa | src/features/30-comercial/00-base/components/SoLeitura.tsx | nao-verificado |
| FTT-30-00-80-300A | Comercial › Base › Quem altera cada negócio (vendedor vê o funil todo, mas só mexe nos seus) | src/features/30-comercial/00-base/edicao.tsx | nao-verificado |
| FTT-30-00-80-310A | Comercial › Base › Equipe convidada do negócio: leitura, convite, aceite e saída no Supabase | src/features/30-comercial/00-base/equipe.ts | nao-verificado |
| FTT-30-20-60-400A | Comercial › Negócio › Equipe do negócio: convidar vendedores e projetistas, entrar e sair | src/features/30-comercial/20-negocio/components/EquipeDoNegocio.tsx | nao-verificado |
| FTT-30-00-90-100A | Comercial › Base › Dados fictícios do protótipo | src/features/30-comercial/00-base/exemplos.ts | nao-verificado |
| FTT-30-00-00-200A | Comercial › Base › Regras do funil (etapas, alertas) | src/features/30-comercial/00-base/logic.ts | nao-verificado |
| FTT-30-00-00-100A | Comercial › Base › Tipos do domínio comercial | src/features/30-comercial/00-base/schemas.ts | nao-verificado |
| FTT-30-00-10-300A | Comercial › Base › Estado do protótipo (em memória) | src/features/30-comercial/00-base/store.ts | nao-verificado |
| FTT-30-10-10-400A | Comercial › Funil › Cartão do negócio | src/features/30-comercial/10-funil/components/CartaoNegocio.tsx | nao-verificado |
| FTT-30-10-20-400A | Comercial › Funil › Barra do funil (carteira, bloqueios, novo lead) e linha de filtros (pessoas, visão, funil) | src/features/30-comercial/10-funil/components/FiltrosFunil.tsx | nao-verificado |
| FTT-30-10-00-400A | Comercial › Funil › Quadro do funil | src/features/30-comercial/10-funil/components/TelaFunil.tsx | nao-verificado |
| FTT-30-20-10-400A | Comercial › Negócio › Barra de etapas | src/features/30-comercial/20-negocio/components/BarraEtapas.tsx | nao-verificado |
| FTT-30-20-20-400A | Comercial › Negócio › Histórico e registro de contato | src/features/30-comercial/20-negocio/components/Historico.tsx | nao-verificado |
| FTT-30-20-30-400A | Comercial › Negócio › Resumo da proposta e do projeto | src/features/30-comercial/20-negocio/components/ResumoLateral.tsx | nao-verificado |
| FTT-30-20-00-400A | Comercial › Negócio › Tela do negócio | src/features/30-comercial/20-negocio/components/TelaNegocio.tsx | nao-verificado |
| FTT-30-30-30-400A | Comercial › Negociação › Desconto (barra, % ou valor), alçada e RT | src/features/30-comercial/30-negociacao/components/ControlesProposta.tsx | nao-verificado |
| FTT-30-30-20-400A | Comercial › Negociação › Ambientes (importação do PROMOB, ordem e itens soltos lançados à mão) | src/features/30-comercial/30-negociacao/components/ListaAmbientes.tsx | nao-verificado |
| FTT-30-30-20-410A | Comercial › Negociação › Revisar o nome e os quatro textos do ambiente (vão para o cliente) | src/features/30-comercial/30-negociacao/components/EditarAmbiente.tsx | nao-verificado |
| FTT-30-30-00-400A | Comercial › Negociação › Mesa de negociação | src/features/30-comercial/30-negociacao/components/MesaNegociacao.tsx | nao-verificado |
| FTT-30-30-40-400A | Comercial › Negociação › Fila de aprovações de desconto | src/features/30-comercial/30-negociacao/components/TelaAprovacoes.tsx | nao-verificado |
| FTT-30-30-00-700A | Comercial › Negociação › Testes do cálculo e da leitura do PROMOB | src/features/30-comercial/30-negociacao/logic.test.ts | nao-verificado |
| FTT-30-30-00-200A | Comercial › Negociação › Cálculo da proposta (valores, pagamento, resultado) | src/features/30-comercial/30-negociacao/logic.ts | nao-verificado |
| FTT-30-30-10-200A | Comercial › Negociação › Leitura da pasta do PROMOB | src/features/30-comercial/30-negociacao/promob.ts | nao-verificado |
| FTT-30-40-10-400A | Comercial › Clientes › Ficha do cliente | src/features/30-comercial/40-clientes/components/FichaCliente.tsx | nao-verificado |
| FTT-30-40-20-400A | Comercial › Clientes › Cadastro rápido de lead | src/features/30-comercial/40-clientes/components/NovoLead.tsx | nao-verificado |
| FTT-30-40-60-400A | Comercial › Clientes › Colocar o cliente de novo no funil, já na etapa escolhida | src/features/30-comercial/40-clientes/components/VoltarAoFunil.tsx | nao-verificado |
| FTT-30-40-00-400A | Comercial › Clientes › Lista de clientes | src/features/30-comercial/40-clientes/components/TelaClientes.tsx | nao-verificado |
| FTT-30-00-30-400A | Comercial › Rotas da área comercial | src/features/30-comercial/RotasComercial.tsx | nao-verificado |
| FTT-30-80-00-100A | Comercial › Fila e briefing › Pedido de orçamento: dados, situação deduzida e ordem da fila | src/features/30-comercial/80-fila/fila.ts | nao-verificado |
| FTT-30-80-00-200A | Comercial › Fila e briefing › Briefing modular: modelo, chaves, contas, progresso e conferência | src/features/30-comercial/80-fila/briefing.ts | nao-verificado |
| FTT-30-80-00-210A | Comercial › Fila e briefing › Fórmulas do briefing (leitura, conferência e conta) | src/features/30-comercial/80-fila/formula.ts | nao-verificado |
| FTT-30-80-00-310A | Comercial › Fila e briefing › Ações: pedir, pegar, passar e devolver o orçamento; salvar briefing e modelo | src/features/30-comercial/80-fila/acoes.ts | nao-verificado |
| FTT-30-80-00-400A | Comercial › Fila e briefing › Tela da fila de orçamentos (abas, "só os meus"; a gestão pega e distribui) | src/features/30-comercial/80-fila/components/TelaFila.tsx | nao-verificado |
| FTT-30-80-00-410A | Comercial › Fila e briefing › Pedir orçamento e resumo do pedido na página do negócio | src/features/30-comercial/80-fila/components/PedidoNoNegocio.tsx | nao-verificado |
| FTT-30-80-00-420A | Comercial › Fila e briefing › Briefing do cliente (gerais, ambientes, progresso; salva sozinho) | src/features/30-comercial/80-fila/components/TelaBriefing.tsx | nao-verificado |
| FTT-30-80-00-430A | Comercial › Fila e briefing › Controle de cada tipo de pergunta do briefing | src/features/30-comercial/80-fila/components/CampoBriefing.tsx | nao-verificado |
| FTT-30-80-00-440A | Comercial › Fila e briefing › Editor do modelo do briefing (perguntas gerais e por ambiente) | src/features/30-comercial/80-fila/components/EditorModelo.tsx | nao-verificado |
| FTT-30-80-00-600A | Comercial › Fila e briefing › Pedido de orçamento, briefing do cliente e modelo do briefing (banco) | supabase/migrations/20261203000006_fila_briefing.sql | nao-verificado |
| FTT-30-80-00-610A | Comercial › Fila e briefing › Projetista vê só os negócios que a gerente de projetos passou para ele (banco) | supabase/migrations/20261204000008_projetista_ve_o_seu.sql | nao-verificado |
| FTT-30-80-00-700A | Comercial › Fila e briefing › Testes do briefing modular e das fórmulas | src/features/30-comercial/80-fila/briefing.test.ts | nao-verificado |
| FTT-30-80-00-720A | Comercial › Fila e briefing › Testes do pedido de orçamento, do briefing e do modelo (banco) | supabase/testes/60_fila_briefing.sql | nao-verificado |
| FTT-30-90-00-200A | Comercial › Promob › Leitura do .txt exportado (peças, avulsos, total e avisos) | src/features/30-comercial/90-promob/leitura.ts | nao-verificado |
| FTT-30-90-00-210A | Comercial › Promob › Leitura do PDF exportado (colunas pelo cabeçalho, linhas pelo número do item) | src/features/30-comercial/90-promob/leituraPdf.ts | nao-verificado |
| FTT-30-90-00-220A | Comercial › Promob › Extrai do PDF os pedaços de texto com posição (pdfjs, carregado só quando precisa) | src/features/30-comercial/90-promob/pdfjs.ts | nao-verificado |
| FTT-30-90-00-230A | Comercial › Promob › Catálogo de cores (código do Promob → padrão da chapa) | src/features/30-comercial/90-promob/cores.ts | nao-verificado |
| FTT-30-90-00-240A | Comercial › Promob › Sugestões de cor, puxador, ferragem e "incluso" a partir das peças | src/features/30-comercial/90-promob/sugestoes.ts | nao-verificado |
| FTT-30-90-00-250A | Comercial › Promob › Junta os arquivos lidos aos ambientes do negócio (substitui só os que vieram) | src/features/30-comercial/90-promob/importar.ts | nao-verificado |
| FTT-30-90-00-400A | Comercial › Promob › Soltar os arquivos do Promob (.txt e PDF, um por ambiente) e o resumo da leitura | src/features/30-comercial/90-promob/components/ImportarPromob.tsx | nao-verificado |
| FTT-30-90-00-260A | Comercial › Promob › Versões apresentadas (R0, R1…): foto, regra da versão em aberto e leitura do banco | src/features/30-comercial/90-promob/versoes.ts | nao-verificado |
| FTT-30-90-00-410A | Comercial › Promob › Botão "Apresentado" e histórico das versões (R0, R1…) na mesa | src/features/30-comercial/90-promob/components/Versoes.tsx | nao-verificado |
| FTT-30-90-00-420A | Comercial › Promob › Catálogo de cores (código do Promob, nome, material, fabricante, amostra) | src/features/30-comercial/90-promob/components/EditorCores.tsx | nao-verificado |
| FTT-30-90-00-700A | Comercial › Promob › Testes da leitura (.txt e PDF), das sugestões e da importação | src/features/30-comercial/90-promob/promob.test.ts | nao-verificado |
| FTT-30-90-00-600A | Comercial › Promob › Versões apresentadas e catálogo de cores (banco) | supabase/migrations/20261203000007_versoes_cores.sql | nao-verificado |
| FTT-30-90-00-720A | Comercial › Promob › Testes das versões apresentadas e do catálogo de cores (banco) | supabase/testes/70_versoes_cores.sql | nao-verificado |
| FTT-30-00-00-000A | Comercial › Interface pública | src/features/30-comercial/index.ts | nao-verificado |
| FTT-00-00-20-200A | Núcleo › Formatação › Moeda, número e data no padrão brasileiro | src/lib/formato.ts | nao-verificado |
| FTT-00-00-30-200A | Núcleo › Utilidades › Leitura de campos de formulário | src/lib/formulario.ts | nao-verificado |
| FTT-30-00-00-700A | Comercial › Base › Testes das regras do funil | src/features/30-comercial/00-base/logic.test.ts | nao-verificado |
| FTT-30-00-10-320A | Comercial › Base › Ações de cadastro e configuração | src/features/30-comercial/00-base/acoes-cadastro.ts | nao-verificado |
| FTT-30-00-10-310A | Comercial › Base › Ações sobre negócios (funil, proposta, aprovação, contrato) | src/features/30-comercial/00-base/acoes-negocio.ts | nao-verificado |
| FTT-30-20-40-400A | Comercial › Negócio › Alterar quem trouxe o contato | src/features/30-comercial/20-negocio/components/EditarCaptacao.tsx | nao-verificado |
| FTT-30-20-50-400A | Comercial › Negócio › Destaques (valor, próximo passo, prazo da etapa e quem cuida) | src/features/30-comercial/20-negocio/components/Destaques.tsx | nao-verificado |
| FTT-30-00-20-420A | Comercial › Base › Avatar com iniciais (quem cuida do card, pessoas do negócio) | src/features/30-comercial/00-base/components/Avatar.tsx | nao-verificado |
| FTT-30-30-60-400A | Comercial › Negociação › Cronograma de pagamento | src/features/30-comercial/30-negociacao/components/Cronograma.tsx | nao-verificado |
| FTT-30-30-70-400A | Comercial › Negociação › DRE do negócio (oculto por padrão) | src/features/30-comercial/30-negociacao/components/PainelDre.tsx | nao-verificado |
| FTT-30-30-50-400A | Comercial › Negociação › Configuração do pagamento | src/features/30-comercial/30-negociacao/components/PainelPagamento.tsx | nao-verificado |
| FTT-30-30-70-200A | Comercial › Negociação › Proposta e DRE a partir de um negócio | src/features/30-comercial/30-negociacao/doNegocio.ts | nao-verificado |
| FTT-30-30-60-200A | Comercial › Negociação › DRE do negócio | src/features/30-comercial/30-negociacao/dre.ts | nao-verificado |
| FTT-30-30-50-700A | Comercial › Negociação › Testes do cronograma e do DRE | src/features/30-comercial/30-negociacao/pagamento.test.ts | nao-verificado |
| FTT-30-30-50-200A | Comercial › Negociação › Plano e cronograma de pagamento | src/features/30-comercial/30-negociacao/pagamento.ts | nao-verificado |
| FTT-30-40-40-400A | Comercial › Clientes › Formulário do cadastro do cliente | src/features/30-comercial/40-clientes/components/FormCliente.tsx | nao-verificado |
| FTT-30-40-30-400A | Comercial › Clientes › Quem trouxe o contato e arquiteto do projeto | src/features/30-comercial/40-clientes/components/SeletorCaptacao.tsx | nao-verificado |
| FTT-30-40-00-700A | Comercial › Clientes › Testes de validação do cadastro | src/features/30-comercial/40-clientes/logic.test.ts | nao-verificado |
| FTT-30-40-00-200A | Comercial › Clientes › Validação de CPF, CNPJ, telefone e e-mail (clientes e profissionais) e dados para contrato | src/features/30-comercial/40-clientes/logic.ts | nao-verificado |
| FTT-30-50-10-400A | Comercial › Cadastros › Formulário de profissional | src/features/30-comercial/50-cadastros/components/FormProfissional.tsx | nao-verificado |
| FTT-30-50-00-400A | Comercial › Cadastros › Profissionais (arquitetos, indicadores; projetistas, vendedoras e gerentes ligados ao login) | src/features/30-comercial/50-cadastros/components/TelaProfissionais.tsx | nao-verificado |
| FTT-30-50-00-600A | Comercial › Cadastros › Gerentes na equipe (gerente comercial e gerente de projetos) (banco) | supabase/migrations/20261204000009_gerentes_na_equipe.sql | nao-verificado |
| FTT-30-50-00-610A | Comercial › Cadastros › Diretoria como opção de "Quem indicou" (banco) | supabase/migrations/20261210000013_diretoria_indica.sql | nao-verificado |
| FTT-30-50-00-720A | Comercial › Cadastros › Testes dos gerentes na equipe (banco) | supabase/testes/80_gerentes.sql | nao-verificado |
| FTT-30-10-00-600A | Comercial › Funil › Ordem manual dos cards na coluna (banco) | supabase/migrations/20261204000010_ordem_dos_cards.sql | nao-verificado |
| FTT-30-10-00-720A | Comercial › Funil › Testes da ordem manual dos cards (banco) | supabase/testes/90_ordem_dos_cards.sql | nao-verificado |
| FTT-30-10-09-300A | Comercial › Funil › Andar de lado no quadro: Shift + rolagem e arrastar o fundo com o mouse | src/features/30-comercial/10-funil/useRolarQuadro.ts | nao-verificado |
| FTT-30-10-17-400A | Comercial › Funil › Confirmação ao soltar um card em outra coluna ("Mover X de A para B?") | src/features/30-comercial/10-funil/components/ConfirmarMovimento.tsx | nao-verificado |
| FTT-30-10-18-400A | Comercial › Funil › Card solto fica no destino até a mudança valer (e volta voando se não valer) | src/features/30-comercial/10-funil/components/PreviaDoArraste.ts | nao-verificado |
| FTT-30-10-19-400A | Comercial › Funil › Contador de cards da coluna que rola para cima ou para baixo quando muda | src/features/30-comercial/10-funil/components/ContadorRolante.tsx | nao-verificado |
| FTT-30-10-21-400A | Comercial › Funil › Coluna "Fechado" (negócios com contrato assinado), recolhida até a pessoa abrir | src/features/30-comercial/10-funil/components/ColunaFechado.tsx | nao-verificado |
| FTT-30-10-76-400A | Comercial › Funil › Busca do funil: "Todos" ou pessoas e clientes escolhidos pelo nome | src/features/30-comercial/10-funil/components/FiltroPessoas.tsx | nao-verificado |
| FTT-30-00-10-350A | Comercial › Base › Estado da janela de novo lead (aberta, minimizada com rascunho, fechada) | src/features/30-comercial/00-base/janelaNovoLead.ts | nao-verificado |
| FTT-30-40-20-410A | Comercial › Clientes › Janela de novo lead por cima da tela, com rascunho minimizado no rodapé | src/features/30-comercial/40-clientes/components/JanelaNovoLead.tsx | nao-verificado |
| FTT-30-60-20-400A | Comercial › Contrato › Documento do contrato e Anexo 01 (impressão) | src/features/30-comercial/60-contrato/components/DocumentoContrato.tsx | nao-verificado |
| FTT-30-60-00-400A | Comercial › Contrato › Emissão do contrato | src/features/30-comercial/60-contrato/components/TelaContrato.tsx | nao-verificado |
| FTT-30-60-30-400A | Comercial › Documentos › Orçamento para o cliente (impressão em PDF) | src/features/30-comercial/60-contrato/components/TelaOrcamento.tsx | nao-verificado |
| FTT-30-60-10-400A | Comercial › Contrato › Texto com trechos em negrito | src/features/30-comercial/60-contrato/components/TextoRico.tsx | nao-verificado |
| FTT-30-60-20-200A | Comercial › Documentos › Cor de sinalização por ambiente (manual da marca) | src/features/30-comercial/60-contrato/cores.ts | nao-verificado |
| FTT-30-60-10-700A | Comercial › Contrato › Testes da forma de pagamento e do memorial | src/features/30-comercial/60-contrato/logic.test.ts | nao-verificado |
| FTT-30-60-10-200A | Comercial › Contrato › Forma de pagamento, data e memorial (Anexo 01) | src/features/30-comercial/60-contrato/logic.ts | nao-verificado |
| FTT-30-60-00-200A | Comercial › Contrato › Modelo do contrato de compra e venda (cláusulas) | src/features/30-comercial/60-contrato/modelo.ts | nao-verificado |
| FTT-30-70-10-400A | Comercial › Gestão › Campos numéricos de parâmetros e prazos | src/features/30-comercial/70-gestao/components/CamposParametros.tsx | nao-verificado |
| FTT-30-70-20-400A | Comercial › Gestão › Contas bancárias do contrato | src/features/30-comercial/70-gestao/components/ContasBancarias.tsx | nao-verificado |
| FTT-30-70-30-400A | Comercial › Gestão › Trilha de auditoria | src/features/30-comercial/70-gestao/components/TelaAuditoria.tsx | nao-verificado |
| FTT-30-70-00-400A | Comercial › Gestão › Parâmetros, prazos e empresa (diretoria) | src/features/30-comercial/70-gestao/components/TelaParametros.tsx | nao-verificado |
| FTT-30-70-40-400A | Comercial › Gestão › O que cada projetista tem em mãos | src/features/30-comercial/70-gestao/components/TelaProjetistas.tsx | nao-verificado |
| FTT-30-00-20-200A | Comercial › Base › Status de cada etapa e próxima ação do card | src/features/30-comercial/00-base/etapas.ts | nao-verificado |
| FTT-30-00-20-700A | Comercial › Base › Testes de status, próxima ação e agenda | src/features/30-comercial/00-base/etapas.test.ts | nao-verificado |
| FTT-30-00-30-200A | Comercial › Base › Botão principal do card e lista "Para fazer hoje" | src/features/30-comercial/00-base/proxima-acao.ts | nao-verificado |
| FTT-30-00-40-200A | Comercial › Base › Datas da agenda e link "Adicionar ao Google Agenda" | src/features/30-comercial/00-base/google-agenda.ts | nao-verificado |
| FTT-30-00-10-330A | Comercial › Base › Ações de etapa e de compromisso (agendar, status, classificar) | src/features/30-comercial/00-base/acoes-agenda.ts | nao-verificado |
| FTT-30-10-30-400A | Comercial › Funil › Status da etapa trocado direto no card | src/features/30-comercial/10-funil/components/SeletorStatus.tsx | nao-verificado |
| FTT-30-10-40-400A | Comercial › Funil › Botão principal do card (próximo passo) | src/features/30-comercial/10-funil/components/BotaoAcao.tsx | nao-verificado |
| FTT-30-10-50-400A | Comercial › Funil › Agendar ou remarcar visita, briefing e apresentação | src/features/30-comercial/10-funil/components/DialogoAgendar.tsx | nao-verificado |
| FTT-30-10-55-400A | Comercial › Funil › Registrar contato, qualificar, classificar, pedir ajustes e avisar status que ainda não pode | src/features/30-comercial/10-funil/components/DialogosEtapa.tsx | nao-verificado |
| FTT-30-10-60-400A | Comercial › Funil › Menu "⋯" do card (remarcar, agenda, nutrição, perdido, excluir) | src/features/30-comercial/10-funil/components/MenuCartao.tsx | nao-verificado |
| FTT-30-10-70-400A | Comercial › Funil › Lista "Para fazer hoje" (recolhida numa linha discreta; abre no clique) | src/features/30-comercial/10-funil/components/ParaHoje.tsx | nao-verificado |
| FTT-30-10-80-400A | Comercial › Agenda › Visitas, briefings e apresentações da semana | src/features/30-comercial/10-funil/components/TelaAgenda.tsx | nao-verificado |
| FTT-30-10-90-400A | Comercial › Funil › Janela de diálogo das ações do card | src/features/30-comercial/10-funil/components/Dialogo.tsx | nao-verificado |
| FTT-30-70-50-400A | Comercial › Gestão › Perfil responsável por cada etapa do funil | src/features/30-comercial/70-gestao/components/ResponsaveisEtapas.tsx | nao-verificado |
| FTT-00-00-40-700A | Núcleo › Utilidades › Testes do valor por extenso | src/lib/extenso.test.ts | nao-verificado |
| FTT-00-00-40-200A | Núcleo › Utilidades › Valor em reais por extenso | src/lib/extenso.ts | nao-verificado |
| FTT-00-00-50-300A | Núcleo › Dados › Camada interna de leitura paginada do Supabase (colunas explícitas, páginas e medição) | src/lib/dados.ts | nao-verificado |
| FTT-00-00-50-700A | Núcleo › Dados › Testes da camada de leitura paginada | src/lib/dados.test.ts | nao-verificado |
| FTT-00-00-50-310A | Núcleo › Dados › Paginação na tela (lista já carregada e lista lida do banco página a página) | src/lib/usePaginacao.ts | nao-verificado |
| FTT-00-00-60-400A | Núcleo › Carregamento › Páginas sob demanda (divisão de código, pré-carga ociosa e entrada animada) | src/lib/sobDemanda.tsx | nao-verificado |
| FTT-00-00-60-410A | Núcleo › Carregamento › Rolagem suave com inércia (roda do mouse) e volta ao topo ao trocar de página | src/lib/rolagemSuave.ts | nao-verificado |
| FTT-00-10-60-400A | Núcleo › Design system › Mostrar mais (fim de lista paginada que carrega sozinho ao aparecer) | src/components/ui/MostrarMais.tsx | nao-verificado |
| FTT-30-00-10-340A | Comercial › Base › Bloquear e desbloquear o card (motivo, previsão e próxima ação) | src/features/30-comercial/00-base/acoes-bloqueio.ts | nao-verificado |
| FTT-30-00-10-730A | Comercial › Base › Testes das automações da agenda, da nutrição, do PROMOB e da aprovação | src/features/30-comercial/00-base/automacoes.test.ts | nao-verificado |
| FTT-30-00-70-200A | Comercial › Banco › Linhas das tabelas do Supabase e conversão para o domínio | src/features/30-comercial/00-base/banco/linhas.ts | nao-verificado |
| FTT-30-00-70-210A | Comercial › Banco › Plano de gravação: o que mudou na tela vira operações no banco | src/features/30-comercial/00-base/banco/plano.ts | nao-verificado |
| FTT-30-00-70-300A | Comercial › Banco › Leitura do comercial no Supabase e execução das operações gravadas | src/features/30-comercial/00-base/banco/api.ts | nao-verificado |
| FTT-30-00-70-310A | Comercial › Banco › Sincronia: carrega do Supabase e grava cada mudança da tela | src/features/30-comercial/00-base/banco/sincronia.ts | nao-verificado |
| FTT-30-00-70-710A | Comercial › Banco › Testes do plano de gravação e da conversão de linhas | src/features/30-comercial/00-base/banco/plano.test.ts | nao-verificado |
| FTT-30-10-95-400A | Comercial › Funil › Bloquear o card (motivo, previsão e próxima ação) | src/features/30-comercial/10-funil/components/DialogoBloqueio.tsx | nao-verificado |
| FTT-30-30-80-200A | Comercial › Negociação › Tabela de taxas do cartão por faixa de volume mensal | src/features/30-comercial/30-negociacao/cartao.ts | nao-verificado |
| FTT-30-30-80-700A | Comercial › Negociação › Testes da tabela do cartão | src/features/30-comercial/30-negociacao/cartao.test.ts | nao-verificado |
| FTT-30-70-60-400A | Comercial › Gestão › Tabela de taxas do cartão (faixa em uso destacada) | src/features/30-comercial/70-gestao/components/TabelaCartao.tsx | nao-verificado |
| FTT-30-70-70-200A | Comercial › Gestão › Comissão da vendedora por faixa de venda no mês e RT dos arquitetos | src/features/30-comercial/70-gestao/comissoes.ts | nao-verificado |
| FTT-30-70-70-400A | Comercial › Gestão › Comissões das vendedoras e RT dos arquitetos no mês | src/features/30-comercial/70-gestao/components/TelaComissoes.tsx | nao-verificado |
| FTT-30-70-70-700A | Comercial › Gestão › Testes das comissões por faixa e do RT | src/features/30-comercial/70-gestao/comissoes.test.ts | nao-verificado |
| FTT-30-70-80-200A | Comercial › Gestão › Rotina: prazo de cada negócio e filas (vencidas, hoje, próximos 3 dias, travados) | src/features/30-comercial/70-gestao/rotina.ts | nao-verificado |
| FTT-30-70-80-400A | Comercial › Gestão › Rotina & Tarefas (fila do dia, travados e pauta da reunião comercial) | src/features/30-comercial/70-gestao/components/TelaRotina.tsx | nao-verificado |
| FTT-30-70-80-700A | Comercial › Gestão › Testes da rotina (prazos e filas) | src/features/30-comercial/70-gestao/rotina.test.ts | nao-verificado |
| FTT-30-70-90-200A | Comercial › Gestão › Painéis de gestão (carteira, contratos, bloqueios, valor por etapa e por pessoa) | src/features/30-comercial/70-gestao/paineis.ts | nao-verificado |
| FTT-30-70-90-400A | Comercial › Gestão › Painéis de gestão (carteira, contratos, bloqueios, valor por etapa e por pessoa) | src/features/30-comercial/70-gestao/components/TelaPaineis.tsx | nao-verificado |
| FTT-30-70-90-700A | Comercial › Gestão › Testes dos painéis de gestão | src/features/30-comercial/70-gestao/paineis.test.ts | nao-verificado |
| FTT-30-70-95-200A | Comercial › Gestão › Catálogo das regras e automações que o sistema aplica, e matriz de permissões | src/features/30-comercial/70-gestao/regras.ts | nao-verificado |
| FTT-30-70-95-400A | Comercial › Gestão › Regras & Automações (catálogo das regras e matriz de permissões) | src/features/30-comercial/70-gestao/components/TelaRegras.tsx | nao-verificado |
| FTT-30-70-95-700A | Comercial › Gestão › Testes do catálogo de regras e da matriz de permissões | src/features/30-comercial/70-gestao/regras.test.ts | nao-verificado |
| FTT-00-20-10-200A | Núcleo › Layout › Menu em mães e filhas (área, seções da área e abas) | src/features/00-nucleo/10-layout/menu.ts | nao-verificado |
| FTT-00-20-10-700A | Núcleo › Layout › Testes do menu em mães e filhas | src/features/00-nucleo/10-layout/menu.test.ts | nao-verificado |
| FTT-30-00-50-200A | Comercial › Filhas da área comercial (até o fechamento) e da configuração do comercial | src/features/30-comercial/menu.ts | nao-verificado |
| FTT-30-00-60-200A | Comercial › Base › Funis do pipeline, SLA e automação de cada etapa, recuar e avançar | src/features/30-comercial/00-base/funis.ts | nao-verificado |
| FTT-30-00-60-700A | Comercial › Base › Testes dos funis, recuar e avançar | src/features/30-comercial/00-base/funis.test.ts | nao-verificado |
| FTT-30-10-85-400A | Comercial › Funil › Visão em tabela do pipeline | src/features/30-comercial/10-funil/components/TabelaFunil.tsx | nao-verificado |
| FTT-30-10-05-200A | Comercial › Funil › Contexto na URL e colunas por status de cada etapa (workspaces) | src/features/30-comercial/10-funil/logic.ts | nao-verificado |
| FTT-30-10-05-700A | Comercial › Funil › Testes do contexto na URL, das colunas por status e da regra de mudar de etapa | src/features/30-comercial/10-funil/logic.test.ts | nao-verificado |
| FTT-30-10-06-300A | Comercial › Funil › Contexto do funil no endereço (funil, pessoa, cliente, visão) e memória da rolagem | src/features/30-comercial/10-funil/useContextoFunil.ts | nao-verificado |
| FTT-30-10-07-300A | Comercial › Funil › Movimento entre o funil e o workspace da etapa, e entre workspaces | src/features/30-comercial/10-funil/transicao.ts | nao-verificado |
| FTT-30-10-08-300A | Comercial › Funil › Quadro de colunas que vai até o fim da tela | src/features/30-comercial/10-funil/useAteOFundo.ts | nao-verificado |
| FTT-30-10-15-400A | Comercial › Funil › Coluna da etapa (cabeçalho que abre o workspace, SLA, cards) | src/features/30-comercial/10-funil/components/ColunaFunil.tsx | nao-verificado |
| FTT-30-10-16-200A | Comercial › Funil › Pílula do cabeçalho das colunas | src/features/30-comercial/10-funil/components/pilula.ts | nao-verificado |
| FTT-30-10-16-400A | Comercial › Funil › Motor de arraste dos cards (mouse, toque e teclado) no Funil e nos workspaces | src/features/30-comercial/10-funil/components/Arraste.tsx | nao-verificado |
| FTT-30-10-25-400A | Comercial › Funil › Trilha do workspace ("← Funil comercial / Etapa") e atalho para as etapas vizinhas (também pelas setas do teclado) | src/features/30-comercial/10-funil/components/TrilhaEtapa.tsx | nao-verificado |
| FTT-30-10-35-400A | Comercial › Funil › Coluna de status dentro do workspace da etapa | src/features/30-comercial/10-funil/components/ColunaStatus.tsx | nao-verificado |
| FTT-30-10-45-400A | Comercial › Funil › Workspace da etapa (colunas por status ou tabela, painel do negócio) | src/features/30-comercial/10-funil/components/TelaEtapa.tsx | nao-verificado |
| FTT-30-10-65-400A | Comercial › Funil › Painel lateral do negócio, aberto de dentro do workspace da etapa | src/features/30-comercial/10-funil/components/PainelNegocio.tsx | nao-verificado |
| FTT-30-10-75-400A | Comercial › Funil › Controle segmentado (pessoas, visão): uma pílula dividida, só uma parte marcada | src/features/30-comercial/10-funil/components/Segmentado.tsx | nao-verificado |
| FTT-30-60-40-400A | Comercial › Contrato › Lista central de orçamentos e contratos | src/features/30-comercial/60-contrato/components/TelaOrcamentos.tsx | nao-verificado |
| FTT-30-60-50-400A | Comercial › Contrato › Faturamento da nota fiscal (integral ou parcial) informado no fechamento | src/features/30-comercial/60-contrato/components/Faturamento.tsx | nao-verificado |
| FTT-30-60-60-400A | Comercial › Contrato › Contrato novo ou termo aditivo a um contrato do mesmo endereço da obra | src/features/30-comercial/60-contrato/components/EscolhaAditivo.tsx | nao-verificado |
| FTT-30-40-50-200A | Comercial › Clientes › Endereço em partes (CEP, logradouro, número, bairro, cidade/UF) e o texto que vai ao contrato | src/features/30-comercial/40-clientes/endereco.ts | nao-verificado |
| FTT-30-40-50-300A | Comercial › Clientes › Consulta de CEP (ViaCEP) para preencher rua, bairro e cidade | src/features/30-comercial/40-clientes/cep.ts | nao-verificado |
| FTT-30-40-50-400A | Comercial › Clientes › Campos do endereço em partes, com busca pelo CEP | src/features/30-comercial/40-clientes/components/CamposEndereco.tsx | nao-verificado |
| FTT-30-40-50-600A | Comercial › Clientes › Endereço em partes (colunas jsonb ao lado do texto) | supabase/migrations/20261206000011_endereco_em_partes.sql | nao-verificado |
| FTT-30-40-50-700A | Comercial › Clientes › Testes do endereço em partes | src/features/30-comercial/40-clientes/endereco.test.ts | nao-verificado |
| FTT-30-40-20-420A | Comercial › Clientes › Cadastro completo opcional e observação, dentro do novo lead | src/features/30-comercial/40-clientes/components/CadastroCompleto.tsx | nao-verificado |
| FTT-30-30-55-200A | Comercial › Negociação › Pagamento fora do padrão e a aprovação | src/features/30-comercial/30-negociacao/excecao.ts | nao-verificado |
| FTT-30-30-55-400A | Comercial › Negociação › Pagamento fora do padrão: aviso na mesa, pedido e decisão | src/features/30-comercial/30-negociacao/components/ExcecaoPagamento.tsx | nao-verificado |
| FTT-30-30-55-600A | Comercial › Negociação › Pagamento fora do padrão com aprovação (funções e trava do contrato) | supabase/migrations/20261206000012_pagamento_fora_do_padrao.sql | nao-verificado |
| FTT-30-30-55-700A | Comercial › Negociação › Testes do pagamento fora do padrão | src/features/30-comercial/30-negociacao/excecao.test.ts | nao-verificado |
| FTT-30-30-55-720A | Comercial › Negociação › Testes do pagamento fora do padrão (banco) | supabase/testes/95_pagamento_fora_do_padrao.sql | nao-verificado |
| FTT-30-40-50-720A | Comercial › Clientes › Testes do endereço em partes (banco) | supabase/testes/92_endereco_em_partes.sql | nao-verificado |
| FTT-30-10-14-400A | Comercial › Funil › Confirmação de exclusão (negócio, cliente, arquiteto ou indicador) | src/features/30-comercial/10-funil/components/ConfirmarExclusao.tsx | nao-verificado |
| FTT-30-00-00-720A | Comercial › Base › Testes da exclusão (quem exclui, impedimentos e plano de gravação) | src/features/30-comercial/00-base/exclusao.test.ts | nao-verificado |
| FTT-30-40-00-620A | Comercial › Clientes › Excluir cliente, negócio e arquiteto/indicador (gestão) e telefone opcional (banco) | supabase/migrations/20261214000014_excluir_cadastros.sql | nao-verificado |
| FTT-30-40-00-730A | Comercial › Clientes › Testes da exclusão de cliente, negócio e arquiteto (banco) | supabase/testes/97_excluir_cadastros.sql | nao-verificado |
| FTT-30-00-10-360A | Comercial › Base › Ações do pagamento fora do padrão (pedir e decidir a aprovação) | src/features/30-comercial/00-base/acoes-excecao.ts | nao-verificado |
| FTT-40-00-00-000A | Operação › Interface pública | src/features/40-operacao/index.ts | nao-verificado |
| FTT-40-00-10-200A | Operação › Base › Etapas da operação e a forma de uma obra (fase 0, sem banco) | src/features/40-operacao/schemas.ts | nao-verificado |
| FTT-40-00-20-200A | Operação › Base › Obras de exemplo da fase 0 (dados fictícios) | src/features/40-operacao/exemplo.ts | nao-verificado |
| FTT-40-00-30-200A | Operação › Base › Regras da obra: cobertura da entrada, saldo na fábrica, montagem e datas do dia 5 | src/features/40-operacao/logic.ts | nao-verificado |
| FTT-40-00-30-700A | Operação › Base › Testes das regras da obra | src/features/40-operacao/logic.test.ts | nao-verificado |
| FTT-40-00-40-300A | Operação › Base › Estado das telas de exemplo (só na memória do navegador) | src/features/40-operacao/store.ts | nao-verificado |
| FTT-40-00-50-200A | Operação › Filhas da mãe "Operação" no menu | src/features/40-operacao/menu.ts | nao-verificado |
| FTT-40-00-30-400A | Operação › Rotas da área da operação (fase 0, telas de exemplo) | src/features/40-operacao/RotasOperacao.tsx | nao-verificado |
| FTT-40-00-60-400A | Operação › Base › Aviso de tela de exemplo (fase 0) | src/features/40-operacao/components/AvisoExemplo.tsx | nao-verificado |
| FTT-40-10-10-400A | Operação › Funil › Quadro da operação por etapa, no desenho do funil comercial (fase 0, exemplo) | src/features/40-operacao/components/TelaFunilOp.tsx | nao-verificado |
| FTT-40-10-20-400A | Operação › Funil › Cartão da obra, no desenho do cartão do funil comercial | src/features/40-operacao/components/CartaoObra.tsx | nao-verificado |
| FTT-40-10-25-200A | Operação › Funil › Situação curta da obra, quem cuida e a data da etapa | src/features/40-operacao/components/situacao.ts | nao-verificado |
| FTT-40-10-30-400A | Operação › Funil › Coluna da etapa, no desenho da coluna do funil comercial | src/features/40-operacao/components/ColunaOp.tsx | nao-verificado |
| FTT-40-10-40-400A | Operação › Funil › Visão em tabela das obras | src/features/40-operacao/components/TabelaOp.tsx | nao-verificado |
| FTT-40-10-50-400A | Operação › Funil › Linha "Para fazer hoje" da operação | src/features/40-operacao/components/ParaHojeOp.tsx | nao-verificado |
| FTT-40-10-60-400A | Operação › Funil › Trilha do workspace da etapa | src/features/40-operacao/components/TrilhaEtapaOp.tsx | nao-verificado |
| FTT-40-10-70-400A | Operação › Funil › Coluna de status do workspace da etapa | src/features/40-operacao/components/ColunaStatusOp.tsx | nao-verificado |
| FTT-40-10-80-400A | Operação › Funil › Workspace da etapa (colunas por status ou tabela) | src/features/40-operacao/components/TelaEtapaOp.tsx | nao-verificado |
| FTT-40-10-12-300A | Operação › Funil › Filtro de pessoas, clientes e visão no endereço | src/features/40-operacao/useFiltroOp.ts | nao-verificado |
| FTT-40-00-15-200A | Operação › Base › Status de cada etapa (colunas do workspace) | src/features/40-operacao/faixas.ts | nao-verificado |
| FTT-40-20-10-400A | Operação › Obra › Tela da obra em tela cheia, no desenho da tela do negócio comercial | src/features/40-operacao/components/TelaObra.tsx | nao-verificado |
| FTT-40-20-20-400A | Operação › Obra › Pedidos à fábrica, cobertura da entrada, saldo na fábrica e frete | src/features/40-operacao/components/PedidosFabrica.tsx | nao-verificado |
| FTT-40-20-30-400A | Operação › Obra › Montagem por ambiente (equipe, descarga com fotos, conclusão e pagamento no dia 5) | src/features/40-operacao/components/MontagemAmbientes.tsx | nao-verificado |
| FTT-40-20-40-400A | Operação › Obra › Termo de entrega pelo celular (assinatura ou print do WhatsApp) e pós-obra | src/features/40-operacao/components/EntregaPosObra.tsx | nao-verificado |
| FTT-40-20-50-400A | Operação › Obra › Trilha das etapas da obra | src/features/40-operacao/components/TrilhaObra.tsx | nao-verificado |
| FTT-40-20-60-400A | Operação › Obra › Destaques e pessoas da obra | src/features/40-operacao/components/DestaquesObra.tsx | nao-verificado |
| FTT-40-30-10-400A | Operação › Montadores › Ambientes por equipe, agenda e o que cada equipe recebe no dia 5 | src/features/40-operacao/components/TelaMontadores.tsx | nao-verificado |
| FTT-40-40-10-400A | Operação › Fábrica › Saldo de cada cliente na fábrica e transferência com aprovação da diretoria | src/features/40-operacao/components/TelaSaldoFabrica.tsx | nao-verificado |
| FTT-50-00-00-000A | Financeiro › Interface pública | src/features/50-financeiro/index.ts | nao-verificado |
| FTT-50-00-10-200A | Financeiro › Base › Lançamentos de exemplo a partir das obras (a receber, a pagar e as datas do dia 5) | src/features/50-financeiro/lancamentos.ts | nao-verificado |
| FTT-50-00-10-700A | Financeiro › Base › Testes dos lançamentos de exemplo | src/features/50-financeiro/lancamentos.test.ts | nao-verificado |
| FTT-50-00-20-300A | Financeiro › Base › Lançamentos das telas de exemplo e as baixas feitas nesta aba | src/features/50-financeiro/store.ts | nao-verificado |
| FTT-50-00-30-200A | Financeiro › Base › Nome do mês por extenso ("2026-12" → "Dezembro de 2026") | src/features/50-financeiro/meses.ts | nao-verificado |
| FTT-50-00-40-400A | Financeiro › Rotas da área financeira (fase 0, telas de exemplo) | src/features/50-financeiro/RotasFinanceiro.tsx | nao-verificado |
| FTT-50-00-50-200A | Financeiro › Filhas da mãe "Financeiro" no menu | src/features/50-financeiro/menu.ts | nao-verificado |
| FTT-50-10-10-400A | Financeiro › Contas › A receber e A pagar (filtro por mês e situação, baixa e PDF para o Conta Azul) | src/features/50-financeiro/components/TelaContas.tsx | nao-verificado |
| FTT-50-20-10-400A | Financeiro › Caixa › Caixa do mês (previsto contra realizado, por categoria) | src/features/50-financeiro/components/TelaCaixa.tsx | nao-verificado |

## Previstos (ciclo 1, depois do protótipo aprovado)

Gravação no Supabase (clientes, profissionais, negócios, atividades, ambientes, aprovações, contratos, parâmetros, auditoria) com RLS por papel; gestão de usuários pelo servidor (service_role só no servidor).
