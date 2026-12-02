# DMRL — Plano de módulos

Lista dos módulos previstos. Módulo fora desta lista não é criado (BREX S2). Emissão atual: **001** (`v001`).

| DMC | Título | Arquivo | Status |
| --- | --- | --- | --- |
| FTT-00-00-00-022A | BREX computável — ESLint | brex/eslint.brex.js | nao-verificado |
| FTT-00-00-00-022B | BREX — configuração ESLint do projeto | eslint.config.js | nao-verificado |
| FTT-00-00-00-022C | BREX — fronteiras entre sistemas | brex/.dependency-cruiser.cjs | nao-verificado |
| FTT-00-00-00-022D | BREX — verificação DMC x DMRL | brex/check-dmc.ts | nao-verificado |
| FTT-00-00-00-100A | Núcleo › Tipos globais | src/types/global.d.ts | nao-verificado |
| FTT-00-00-10-200A | Núcleo › Configuração › Leitura da configuração pública | src/lib/config.ts | nao-verificado |
| FTT-00-00-10-300A | Núcleo › Configuração › Cliente Supabase | src/lib/supabase.ts | nao-verificado |
| FTT-00-10-00-000A | Núcleo › Design system › Interface pública | src/components/ui/index.ts | nao-verificado |
| FTT-00-10-00-400A | Núcleo › Design system › Tokens | src/styles/tokens.css | nao-verificado |
| FTT-00-10-10-400A | Núcleo › Design system › Botão | src/components/ui/Botao.tsx | nao-verificado |
| FTT-00-10-20-400A | Núcleo › Design system › Campo de formulário | src/components/ui/Campo.tsx | nao-verificado |
| FTT-00-20-00-000A | Núcleo › Layout › Interface pública | src/features/00-nucleo/index.ts | nao-verificado |
| FTT-00-20-00-400A | Núcleo › Layout › Estrutura do app | src/features/00-nucleo/10-layout/components/Estrutura.tsx | nao-verificado |
| FTT-00-20-10-400A | Núcleo › Layout › Página em construção | src/features/00-nucleo/10-layout/components/PaginaEmConstrucao.tsx | nao-verificado |
| FTT-00-20-20-400A | Núcleo › Layout › Página inicial | src/features/00-nucleo/10-layout/components/PaginaInicio.tsx | nao-verificado |
| FTT-00-30-00-400A | Núcleo › App › Ponto de entrada | src/app/main.tsx | nao-verificado |
| FTT-00-30-10-400A | Núcleo › App › Rotas e controle de sessão | src/app/App.tsx | nao-verificado |
| FTT-10-00-00-000A | Identidade e acesso › Interface pública | src/features/10-acesso/index.ts | nao-verificado |
| FTT-10-10-00-100A | Identidade e acesso › Sessão › Tipos e schemas | src/features/10-acesso/10-sessao/schemas.ts | nao-verificado |
| FTT-10-10-00-200A | Identidade e acesso › Sessão › Permissão e alçada | src/features/10-acesso/10-sessao/logic.ts | nao-verificado |
| FTT-10-10-00-300A | Identidade e acesso › Sessão › Login e perfil | src/features/10-acesso/10-sessao/api.ts | nao-verificado |
| FTT-10-10-10-300A | Identidade e acesso › Sessão › Hook da sessão atual | src/features/10-acesso/10-sessao/useSessao.ts | nao-verificado |
| FTT-10-10-00-400A | Identidade e acesso › Sessão › Tela de login | src/features/10-acesso/10-sessao/components/TelaLogin.tsx | nao-verificado |
| FTT-10-10-00-600A | Identidade e acesso › Sessão › Perfis e RLS | supabase/migrations/20261202000001_perfis.sql | nao-verificado |
| FTT-10-10-90-600A | Identidade e acesso › Sessão › Primeiro acesso (modelo) | supabase/seed.sql | nao-verificado |
| FTT-10-10-00-700A | Identidade e acesso › Sessão › Testes | src/features/10-acesso/10-sessao/logic.test.ts | nao-verificado |
| FTT-90-00-00-900A | Infraestrutura › Configuração do Vite | vite.config.ts | nao-verificado |
| FTT-90-10-00-500A | Infraestrutura › Servidor web | server/index.ts | nao-verificado |
| FTT-90-10-00-900A | Infraestrutura › Imagem de produção | Dockerfile | nao-verificado |

## Previstos (ciclo 1, após aprovação das telas)

Clientes (20), negócios e funis (30), atividades, importação PROMOB, mesa de negociação, contrato. Entram aqui quando o protótipo for aprovado.
