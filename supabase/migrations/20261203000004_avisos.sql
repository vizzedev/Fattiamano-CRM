-- DMC:    FTT-00-40-30-600A
-- Título: Núcleo › Início › Mural de avisos (tabela e permissões)
-- BREX:   FTT-00-00-00-022A
--
-- Todos os perfis ativos leem os avisos ativos. Diretoria, gerência comercial e
-- coordenação de pós-venda publicam e arquivam. Aviso não se apaga: arquiva (ativo = false).

create or replace function public.publica_aviso() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.papel_atual() in ('diretoria', 'gerente_comercial', 'coordenacao_pos_venda'), false)
$$;
revoke all on function public.publica_aviso() from public;
grant execute on function public.publica_aviso() to authenticated;

create table public.avisos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 1 and 120),
  texto text not null default '' check (char_length(texto) <= 1000),
  tom text not null default 'geral' check (tom in ('geral', 'importante', 'comemoracao')),
  fixado boolean not null default false,
  ativo boolean not null default true,
  autor text not null default '',
  criado_por uuid default auth.uid() references public.perfis (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.avisos is 'SNS 00-40-30 — mural de avisos da tela inicial';

-- Autor e criador vêm da sessão, não do app.
create or replace function public.preencher_aviso() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.criado_por := auth.uid();
  new.autor := coalesce(public.nome_atual(), '');
  new.created_at := now();
  return new;
end;
$$;

create trigger avisos_preencher before insert on public.avisos
  for each row execute function public.preencher_aviso();
create trigger avisos_updated_at before update on public.avisos
  for each row execute function public.atualizar_updated_at();

alter table public.avisos enable row level security;

create policy avisos_todos_leem on public.avisos
  for select to authenticated using (ativo and public.papel_atual() is not null);

create policy avisos_gestao_le_arquivados on public.avisos
  for select to authenticated using (public.publica_aviso());

create policy avisos_gestao_publica on public.avisos
  for insert to authenticated with check (public.publica_aviso());

create policy avisos_gestao_altera on public.avisos
  for update to authenticated using (public.publica_aviso()) with check (public.publica_aviso());

grant select, insert, update on public.avisos to authenticated;
