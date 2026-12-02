-- DMC:    FTT-90-20-00-700A
-- Título: Infraestrutura › Banco › Simulação mínima do Supabase para testar as migrações num Postgres comum
-- Só para testes locais: papéis anon/authenticated, auth.users e auth.uid() lendo request.jwt.claim.sub.
-- Os papéis valem para o servidor inteiro: só cria se ainda não existem (permite rodar de novo).
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth to authenticated, anon;
grant execute on function auth.uid() to authenticated, anon;
grant usage on schema public to authenticated, anon;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated;
