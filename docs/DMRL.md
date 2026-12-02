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
| FTT-00-10-30-400A | Núcleo › Design system › Etiqueta e painel | src/components/ui/Etiqueta.tsx | nao-verificado |
| FTT-30-00-20-400A | Comercial › Base › Abas do comercial e aviso de protótipo | src/features/30-comercial/00-base/components/LayoutComercial.tsx | nao-verificado |
| FTT-30-00-90-100A | Comercial › Base › Dados fictícios do protótipo | src/features/30-comercial/00-base/exemplos.ts | nao-verificado |
| FTT-30-00-00-200A | Comercial › Base › Regras do funil (etapas, alertas) | src/features/30-comercial/00-base/logic.ts | nao-verificado |
| FTT-30-00-00-100A | Comercial › Base › Tipos do domínio comercial | src/features/30-comercial/00-base/schemas.ts | nao-verificado |
| FTT-30-00-10-300A | Comercial › Base › Estado do protótipo (em memória) | src/features/30-comercial/00-base/store.ts | nao-verificado |
| FTT-30-10-10-400A | Comercial › Funil › Cartão do negócio | src/features/30-comercial/10-funil/components/CartaoNegocio.tsx | nao-verificado |
| FTT-30-10-20-400A | Comercial › Funil › Filtros (tipo e vendedora) | src/features/30-comercial/10-funil/components/FiltrosFunil.tsx | nao-verificado |
| FTT-30-10-00-400A | Comercial › Funil › Quadro do funil | src/features/30-comercial/10-funil/components/TelaFunil.tsx | nao-verificado |
| FTT-30-20-10-400A | Comercial › Negócio › Barra de etapas | src/features/30-comercial/20-negocio/components/BarraEtapas.tsx | nao-verificado |
| FTT-30-20-20-400A | Comercial › Negócio › Histórico e registro de contato | src/features/30-comercial/20-negocio/components/Historico.tsx | nao-verificado |
| FTT-30-20-30-400A | Comercial › Negócio › Resumo da proposta e do projeto | src/features/30-comercial/20-negocio/components/ResumoLateral.tsx | nao-verificado |
| FTT-30-20-00-400A | Comercial › Negócio › Tela do negócio | src/features/30-comercial/20-negocio/components/TelaNegocio.tsx | nao-verificado |
| FTT-30-30-30-400A | Comercial › Negociação › Desconto, pagamento e alçada | src/features/30-comercial/30-negociacao/components/ControlesProposta.tsx | nao-verificado |
| FTT-30-30-20-400A | Comercial › Negociação › Ambientes e importação do PROMOB | src/features/30-comercial/30-negociacao/components/ListaAmbientes.tsx | nao-verificado |
| FTT-30-30-00-400A | Comercial › Negociação › Mesa de negociação | src/features/30-comercial/30-negociacao/components/MesaNegociacao.tsx | nao-verificado |
| FTT-30-30-40-400A | Comercial › Negociação › Fila de aprovações de desconto | src/features/30-comercial/30-negociacao/components/TelaAprovacoes.tsx | nao-verificado |
| FTT-30-30-00-700A | Comercial › Negociação › Testes do cálculo e da leitura do PROMOB | src/features/30-comercial/30-negociacao/logic.test.ts | nao-verificado |
| FTT-30-30-00-200A | Comercial › Negociação › Cálculo da proposta (valores, pagamento, resultado) | src/features/30-comercial/30-negociacao/logic.ts | nao-verificado |
| FTT-30-30-10-200A | Comercial › Negociação › Leitura da pasta do PROMOB | src/features/30-comercial/30-negociacao/promob.ts | nao-verificado |
| FTT-30-40-10-400A | Comercial › Clientes › Ficha do cliente | src/features/30-comercial/40-clientes/components/FichaCliente.tsx | nao-verificado |
| FTT-30-40-20-400A | Comercial › Clientes › Cadastro rápido de lead | src/features/30-comercial/40-clientes/components/NovoLead.tsx | nao-verificado |
| FTT-30-40-00-400A | Comercial › Clientes › Lista de clientes | src/features/30-comercial/40-clientes/components/TelaClientes.tsx | nao-verificado |
| FTT-30-00-30-400A | Comercial › Rotas da área comercial | src/features/30-comercial/RotasComercial.tsx | nao-verificado |
| FTT-30-00-00-000A | Comercial › Interface pública | src/features/30-comercial/index.ts | nao-verificado |
| FTT-00-00-20-200A | Núcleo › Formatação › Moeda, número e data no padrão brasileiro | src/lib/formato.ts | nao-verificado |
| FTT-00-00-30-200A | Núcleo › Utilidades › Leitura de campos de formulário | src/lib/formulario.ts | nao-verificado |
| FTT-30-00-00-700A | Comercial › Base › Testes das regras do funil | src/features/30-comercial/00-base/logic.test.ts | nao-verificado |

## Previstos (ciclo 1, depois do protótipo aprovado)

Gravação no Supabase (clientes, negócios, atividades, ambientes, aprovações) com RLS por papel, contrato e PDF do orçamento.
