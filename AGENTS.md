# Fattiamano CRM — guia para agentes

**O que é:** CRM da Fattiamano (móveis planejados e soltos, Campo Grande/MS). Área 1: comercial, do lead ao contrato. Área 2: pós-venda e gestão (pedido à fábrica, levas, montagem, assistências, financeiro). Nível **N2** (MVP online).

**Stack:** React 19 + Vite + Tailwind 4 + TanStack Query + Zod; Supabase (auto-hospedado no Coolify) para banco, login e arquivos; servidor Express (Node 22, porta 3000) que entrega o front, `/health` e `/config.js`.

**Comandos**
- `npm run dev`: front em modo desenvolvimento (usa `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` do `.env.local`).
- `npm run build` e `node server/index.ts`: produção local na porta 3000.
- `npm test`: testes (Vitest).
- `npm run brex`: tipos + lint + fronteiras + DMC. Tem que passar limpo antes de cada commit.

**Leia antes de mexer:** `docs/programa.md`, `docs/decisoes.md`, `docs/glossario.md`, `docs/SNS.md`, `docs/DMRL.md`, `brex/BREX.md`.

**Regras:** um sistema só importa outro pelo `index.ts`; regra de negócio só em `logic.ts`; todo arquivo com cabeçalho DMC listado na DMRL; consultas com colunas explícitas e paginação; RLS em toda tabela; `service_role` só no servidor.

**Design system:** `src/styles/tokens.css` (terracota `#BB5929`, chumbo `#383D4B`, petróleo `#2A919E`, fonte Inter) e `src/components/ui`.

**Git:** branch por módulo → preview local → aprovação do dono do produto → commit `feat(FTT-SS-SE-AS-ICV): ...` → PR. A `main` publica sozinha no Coolify.
