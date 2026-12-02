-- DMC:    FTT-10-10-00-600A
-- Título: Identidade e acesso › Sessão › Perfis de usuário e permissões (RLS)
-- BREX:   FTT-00-00-00-022A

create type public.papel as enum (
  'diretoria', 'gerente_comercial', 'vendedor', 'projetista',
  'supervisao_tecnica', 'financeiro', 'coordenacao_pos_venda', 'montador'
);

create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 120),
  papel public.papel not null,
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.perfis is 'SNS 10-10-00 — perfil e papel de cada usuário da equipe';

create or replace function public.atualizar_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger perfis_updated_at before update on public.perfis
  for each row execute function public.atualizar_updated_at();

-- Papel do usuário logado, lido sem passar pela RLS (evita recursão nas políticas).
create or replace function public.papel_atual() returns public.papel
language sql stable security definer set search_path = public as $$
  select papel from public.perfis where id = auth.uid() and ativo
$$;
revoke all on function public.papel_atual() from public;
grant execute on function public.papel_atual() to authenticated;

alter table public.perfis enable row level security;

create policy perfis_le_o_proprio on public.perfis
  for select to authenticated using (id = auth.uid());

create policy perfis_diretoria_le_todos on public.perfis
  for select to authenticated using (public.papel_atual() = 'diretoria');

create policy perfis_diretoria_altera on public.perfis
  for all to authenticated
  using (public.papel_atual() = 'diretoria')
  with check (public.papel_atual() = 'diretoria');
