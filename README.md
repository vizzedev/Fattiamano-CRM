# Fattiamano CRM

CRM da Fattiamano: do primeiro contato à última assistência.

## Rodar localmente

```bash
npm ci
cp .env.example .env.local   # preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
npm run dev
```

## Produção (Coolify)

- Build pelo `Dockerfile` da raiz; o container escuta a porta **3000**; saúde em `/health`.
- Variáveis no Coolify: `SUPABASE_URL` (endereço HTTPS do Supabase), `SUPABASE_ANON_KEY` (chave pública), `APP_AMBIENTE=producao`.
- A chave `service_role` **não** é usada pelo front e nunca entra no repositório.
- Banco: aplique `supabase/migrations/*.sql` no Supabase (SQL Editor do Studio) e crie o primeiro usuário da diretoria seguindo `supabase/seed.sql`.

## Qualidade

`npm run brex` e `npm test` antes de cada commit. Regras em `brex/BREX.md`.
