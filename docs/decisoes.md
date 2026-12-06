# Diário de decisões

| Data | Decisão | Alternativas descartadas | Motivo |
| --- | --- | --- | --- |
| 2026-12-02 | Nível N2 (MVP online), validado localmente antes | N1 local; N3 direto | Equipe usa cedo, com login e permissões no servidor desde o início |
| 2026-12-02 | Ciclos: 1 comercial, 2 pós-venda, 3 financeiro | Tudo de uma vez | Cada ciclo entrega algo em uso |
| 2026-12-02 | Cliente com N negócios; tipo Planejados ou Soltos, cada um com seu funil | Um negócio com itens mistos | Funis e pós-venda são diferentes |
| 2026-12-02 | Contratos separados para planejados e soltos | Contrato único | Decisão do usuário: fornecedor, prazo e pós-venda diferentes |
| 2026-12-02 | Supabase auto-hospedado no Coolify da VPS | Supabase na nuvem; Postgres puro | Escolha do usuário; nuvem é plano B |
| 2026-12-02 | Deploy igual ao VIZZE Compras: Dockerfile na raiz, 2 etapas, Express, porta 3000 | Nginx estático | Padrão que a equipe já opera no Coolify |
| 2026-12-02 | Login pelo Supabase Auth + RLS por papel (não JWT próprio como no Compras) | Sessão própria com bcrypt/JWT | Permissões ficam no banco; menos código de segurança próprio |
| 2026-12-02 | Configuração pública lida em tempo de execução (/config.js) | Variáveis VITE_ no build | Trocar chave no Coolify sem rebuild |
| 2026-12-02 | Node 22 executa o servidor TypeScript direto (sem tsx) | tsx como no Compras | Node 22.18+ já remove os tipos; uma dependência a menos |
| 2026-12-02 | Perfil "Supervisão técnica" adicionado (8 perfis) | 7 perfis | O Miro mostra a supervisora conferindo PI e plano de montagem |
| 2026-12-02 | Gerente comercial vê os negócios de todas as vendedoras | Só da própria equipe | Resposta do usuário (pergunta 1 da E2) |
| 2026-12-02 | Custo e margem ficam ocultos por padrão na mesa, com botão para mostrar | Esconder da vendedora sempre | Resposta do usuário: pode ver, mas não aparece na tela durante o atendimento |
| 2026-12-02 | Captação pode ser do arquiteto quando o cliente é dele, com comissão diferente | Captação sempre da loja | Resposta do usuário; percentuais a confirmar |
| 2026-12-02 | Alerta de negócio parado após 3 dias sem contato | 5 dias | Resposta do usuário |
| 2026-12-02 | PDF do orçamento segue o modelo atual, com design renovado | PDF novo do zero | Resposta do usuário |
| 2026-12-02 | Arquiteto recebe só RT (reserva técnica), padrão 10%, ajustável por negócio | Comissão de 5% do protótipo v7 | Resposta do usuário |
| 2026-12-04 | Workspaces por etapa do Funil: clicar no cabeçalho abre a etapa em /comercial/etapa/:etapa, com colunas por status e painel lateral do negócio; funil, pessoa e visão ficam na URL | Lista dedicada (A); cada negócio como coluna (B) | Resposta do usuário ao plano (Alternativa C, aprovada por enquanto) |
| 2026-12-04 | Pular etapas para a frente é só da gestão também ao arrastar (Kanban, Tabela, workspace) | Arraste livre | Resposta do usuário (pergunta 7 do plano) |
| 2026-12-04 | Vendedor e projetista com cadastro ligado ao login veem o que o banco devolve, sem filtro por primeiro nome | Filtro pelo primeiro nome | Resposta do usuário (pergunta 11); nome completo no cadastro deixava a tela vazia |
| 2026-12-04 | Transição funil ⇄ etapa: a coluna aberta cresce até virar o workspace e as outras saem pelos lados (voltar faz o inverso) | Mergulho com zoom; deslizar como página | Escolha do usuário depois de ver a fase 1 no teste |
| 2026-12-04 | Abrir etapa: a pílula do cabeçalho cresce até cobrir a página (véu na cor da etapa) e o workspace surge; voltar recolhe para o cabeçalho; workspaces paginam com setas ← → e movimento lateral; pessoas e visão em controle segmentado; "Para fazer hoje" recolhido | Coluna se expande (PR 14) | Retorno do usuário no app de teste |
| 2026-12-04 | Fase 2: arraste dos cards com dnd-kit (mouse com limite de 6 px, toque segurando 0,2 s, teclado Espaço/← →/Esc), card flutuante, espaço vazio, coluna que aceita ou recusa com o motivo, pouso | Arraste nativo do navegador | Plano aprovado (perguntas 13 e 24) |
| 2026-12-04 | Fase 3, item 1: ordem manual dos cards (coluna negocios.posicao, número com folga entre vizinhos; sem posição, o card fica depois dos ordenados). No workspace, só reordena dentro da mesma coluna de status, porque trocar de status passa por janela que pode ser cancelada | Ordem fixa pela data | Escolha do usuário ("Pode, com backup antes") |
| 2026-12-04 | Card do funil enxuto: status só para ler (troca no workspace e na tela do negócio), código só ao passar o mouse, prazos em selos com ícone ("9d", "2m"), avatar de quem cuida, sem Recuar/Avançar (o arraste substitui), clique em qualquer parte abre | Card com lista de textos e seletor de status | Retorno do usuário no app de teste |
| 2026-12-04 | Tela e painel do negócio: destaques (valor, próximo passo, prazo, quem cuida), etapas como trilha, histórico em linha do tempo com ícones, pessoas com avatar | Listas com linhas tracejadas | Retorno do usuário no app de teste |
| 2026-12-04 | Soltar card em outra coluna pede confirmação ("Mover X de A para B?"), exceto Emitido→Assinado, que já tem a própria confirmação | Mover direto | Pedido do usuário (evitar mover por engano) |
| 2026-12-04 | Filtro de pessoas: "Todos" ou busca (fechada por padrão) com várias pessoas; no endereço, um parâmetro pessoa por nome. Filtros numa linha só, novo lead à direita | Uma pílula por pessoa | Pedido do usuário |
| 2026-12-04 | Novo lead em janela por cima da tela; clicar fora com algo digitado minimiza o rascunho numa pílula no rodapé (centro) | Página própria /comercial/novo-lead (continua existindo para links) | Pedido do usuário |
| 2026-12-04 | Colunas dos workspaces com 20rem fixos (funil: 17rem); setas dão a volta entre a última e a primeira etapa | Colunas esticadas; parar nas pontas | Pedido do usuário |
| 2026-12-04 | Card solto em outra coluna fica no destino enquanto a confirmação (ou a janela de agendar/assinar) está aberta; cancelar faz o card voltar voando para a origem | Card volta à origem e espera a confirmação | Retorno do usuário no app de teste |
| 2026-12-04 | Painel lateral do negócio entra de fora da tela com embalo e conteúdo em cascata; ao fechar, sai acelerando antes de a rota mudar | Deslizar curto (32 px) e sumir na hora | Pedido do usuário |
| 2026-12-04 | Seletores Todos/Pessoas e Kanban/Tabela em tom neutro (--clay-neutro): trilho branco quebrado e opção branca no tema claro, chumbo no escuro | Menta e azul pastel | Pedido do usuário |
| 2026-12-04 | Colunas do funil: cabeçalho sempre com a cor da etapa; fundo neutro que se enche de cor de cima para baixo no hover (só com mouse) | Coluna inteira neutra até o hover | Retorno do usuário sobre o experimento |
| 2026-12-04 | Colunas do funil voltam a ter fundo colorido sempre; ao arrastar um card sobre outra coluna, ela se enche de cima para baixo com uma cor mais viva | Fundo neutro com cor no hover | Retorno do usuário (fim do experimento) |
| 2026-12-04 | Valor "Em carteira" (funil e painéis de gestão) conta subindo até o total ao abrir a tela; leitor de tela lê só o total | Valor fixo | Pedido do usuário |
| 2026-12-04 | Contador de cards das colunas (funil e workspaces) rola para cima quando entra card e para baixo quando sai (0,34 s) | Número troca seco | Pedido do usuário |
| 2026-12-06 | Novo lead ganha "Completar cadastro agora" (opcional: pessoa física/empresa, CPF/CNPJ, e-mail, endereços) e um campo de observação que vira a primeira anotação do histórico | Cadastro completo só na ficha, depois | Retorno do usuário de teste (anotações de 05/12), pacote A aprovado |
| 2026-12-06 | Endereço em partes (CEP com busca no ViaCEP, rua, número, complemento, bairro, cidade, UF) em jsonb ao lado do texto; o texto continua sendo o do contrato e é montado das partes. Cadastro antigo mostra o texto de hoje e só muda se as partes forem preenchidas | Trocar o texto por colunas | Retorno do usuário de teste, pacote B; app antigo e contrato seguem funcionando |
| 2026-12-06 | Desconto digitado em R$ fica exato (guardado no plano de pagamento, sem migração); o % do negócio segue arredondado para baixo e é ele que decide a alçada. Mudou o % ou a tabela, o valor em R$ deixa de valer sozinho | % arredondado mudando o valor em centavos ou reais | Retorno do usuário de teste, pacote B |
| 2026-12-06 | Pagamento fora do padrão (saldo no Pix sem juros além do limite, entrada em mais de 4 vezes, entrada abaixo do custo de fábrica) pode ser montado pelo vendedor, mas orçamento e contrato só saem com aprovação da gerência comercial ou da diretoria; a aprovação vale enquanto a condição couber no que foi aprovado. Garantido no banco (emitir_contrato) | Só aviso na mesa; travar tudo | Escolha do usuário no cartão (opção "Isso e entrada em mais de 4x") |
