-- DMC:    FTT-10-20-00-600A
-- Título: Identidade e acesso › Usuários e permissões › Dados do login, troca de senha e matriz de ver/editar por perfil
-- BREX:   FTT-00-00-00-022A
--
-- O login (auth.users) é criado pelo servidor do app com a chave de serviço, só a pedido da diretoria.
-- Aqui ficam: o e-mail e o telefone no perfil (para a tela de usuários), a marca de senha provisória
-- e a matriz de permissões (perfil × recurso → nenhum, ver ou editar), que a diretoria ajusta.
-- O escopo dos dados continua nas políticas de cada tabela (ex.: vendedora só vê os próprios negócios).

alter table public.perfis
  add column email text not null default '' check (char_length(email) <= 160),
  add column telefone text not null default '' check (char_length(telefone) <= 30),
  add column trocar_senha boolean not null default false;

comment on column public.perfis.trocar_senha is 'Senha provisória: o app pede uma senha nova no próximo acesso';

-- Quem acabou de trocar a senha tira a própria marca (e só ela: não muda papel nem ativo).
create or replace function public.senha_trocada() returns void
language sql security definer set search_path = public as $$
  update public.perfis set trocar_senha = false where id = auth.uid()
$$;
revoke all on function public.senha_trocada() from public;
grant execute on function public.senha_trocada() to authenticated;

-- ---------------------------------------------------------------- matriz de permissões
create table public.permissoes (
  papel public.papel not null,
  recurso text not null check (recurso ~ '^[a-z_]{2,40}$'),
  nivel text not null check (nivel in ('nenhum', 'ver', 'editar')),
  updated_at timestamptz not null default now(),
  primary key (papel, recurso)
);
comment on table public.permissoes is 'SNS 10-20 — o que cada perfil vê e edita, por recurso (tela ou ação)';
create trigger permissoes_updated_at before update on public.permissoes
  for each row execute function public.atualizar_updated_at();

-- A diretoria sempre pode tudo; os outros seguem a matriz. Sem linha, não pode.
create or replace function public.pode(p_recurso text, p_editar boolean default false) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when public.papel_atual() is null then false
    when public.papel_atual() = 'diretoria' then true
    else coalesce((
      select case when p_editar then p.nivel = 'editar' else p.nivel in ('ver', 'editar') end
      from public.permissoes p where p.papel = public.papel_atual() and p.recurso = p_recurso
    ), false)
  end
$$;
revoke all on function public.pode(text, boolean) from public;
grant execute on function public.pode(text, boolean) to authenticated;

alter table public.permissoes enable row level security;
create policy permissoes_le_o_proprio on public.permissoes for select to authenticated
  using (papel = public.papel_atual() or public.papel_atual() = 'diretoria');
create policy permissoes_diretoria on public.permissoes for all to authenticated
  using (public.papel_atual() = 'diretoria') with check (public.papel_atual() = 'diretoria' and papel <> 'diretoria');

-- Matriz de partida (a mesma do app em src/features/10-acesso/20-permissoes/matriz.ts).
insert into public.permissoes (papel, recurso, nivel)
select papel::public.papel, recurso, nivel from (values
  ('gerente_comercial', 'funil', 'editar'), ('vendedor', 'funil', 'editar'), ('projetista', 'funil', 'editar'), ('supervisao_tecnica', 'funil', 'ver'),
  ('gerente_comercial', 'agenda', 'editar'), ('vendedor', 'agenda', 'editar'), ('projetista', 'agenda', 'editar'), ('supervisao_tecnica', 'agenda', 'ver'),
  ('gerente_comercial', 'rotina', 'editar'), ('vendedor', 'rotina', 'editar'), ('projetista', 'rotina', 'editar'), ('supervisao_tecnica', 'rotina', 'ver'),
  ('gerente_comercial', 'clientes', 'editar'), ('vendedor', 'clientes', 'editar'), ('projetista', 'clientes', 'ver'), ('supervisao_tecnica', 'clientes', 'ver'),
  ('gerente_comercial', 'especificadores', 'editar'), ('vendedor', 'especificadores', 'editar'), ('projetista', 'especificadores', 'ver'), ('supervisao_tecnica', 'especificadores', 'ver'),
  ('gerente_comercial', 'mesa', 'editar'), ('vendedor', 'mesa', 'editar'), ('projetista', 'mesa', 'ver'), ('supervisao_tecnica', 'mesa', 'ver'),
  ('gerente_comercial', 'dre', 'ver'), ('vendedor', 'dre', 'ver'),
  ('gerente_comercial', 'aprovacoes', 'editar'),
  ('gerente_comercial', 'orcamentos', 'editar'), ('vendedor', 'orcamentos', 'editar'), ('projetista', 'orcamentos', 'ver'), ('supervisao_tecnica', 'orcamentos', 'ver'),
  ('gerente_comercial', 'fila', 'editar'), ('vendedor', 'fila', 'ver'), ('projetista', 'fila', 'editar'), ('supervisao_tecnica', 'fila', 'editar'),
  ('gerente_comercial', 'briefing', 'editar'), ('vendedor', 'briefing', 'editar'), ('projetista', 'briefing', 'editar'), ('supervisao_tecnica', 'briefing', 'editar'),
  ('gerente_comercial', 'modelo_briefing', 'ver'), ('projetista', 'modelo_briefing', 'ver'), ('supervisao_tecnica', 'modelo_briefing', 'editar'),
  ('gerente_comercial', 'promob', 'editar'), ('vendedor', 'promob', 'ver'), ('projetista', 'promob', 'editar'), ('supervisao_tecnica', 'promob', 'editar'),
  ('gerente_comercial', 'cores', 'ver'), ('vendedor', 'cores', 'ver'), ('projetista', 'cores', 'ver'), ('supervisao_tecnica', 'cores', 'editar'),
  ('gerente_comercial', 'gestao', 'ver'),
  ('gerente_comercial', 'parametros', 'ver'),
  ('gerente_comercial', 'avisos', 'editar'), ('coordenacao_pos_venda', 'avisos', 'editar')
) as m (papel, recurso, nivel);

-- Cadastro de especificadores e equipe passa a seguir a matriz (além do escopo que já existia).
drop policy profissionais_grava on public.profissionais;
create policy profissionais_grava on public.profissionais for insert to authenticated
  with check (public.papel_comercial() and public.pode('especificadores', true));
drop policy profissionais_altera on public.profissionais;
create policy profissionais_altera on public.profissionais for update to authenticated
  using (public.pode('especificadores', true) and (public.gestao_comercial() or tipo in ('arquiteto', 'indicador')))
  with check (public.pode('especificadores', true) and (public.gestao_comercial() or tipo in ('arquiteto', 'indicador')));

-- Clientes, negócios e agenda: além do escopo (quem vê o quê), gravar exige "editar" na matriz.
drop policy clientes_cria on public.clientes;
create policy clientes_cria on public.clientes for insert to authenticated
  with check (public.papel_comercial() and criado_por = auth.uid() and public.pode('clientes', true));
drop policy clientes_altera on public.clientes;
create policy clientes_altera on public.clientes for update to authenticated
  using (public.ve_cliente(id, criado_por) and public.pode('clientes', true)) with check (public.papel_comercial());

drop policy negocios_cria on public.negocios;
create policy negocios_cria on public.negocios for insert to authenticated
  with check (public.papel_comercial() and criado_por = auth.uid() and public.pode('funil', true)
              and (public.ve_todo_comercial() or vendedora_id = public.vendedora_atual()));
drop policy negocios_altera on public.negocios;
create policy negocios_altera on public.negocios for update to authenticated
  using (public.ve_negocio(negocios) and (public.pode('funil', true) or public.pode('mesa', true)))
  with check (public.ve_negocio(negocios));

drop policy compromissos_cria on public.compromissos;
create policy compromissos_cria on public.compromissos for insert to authenticated
  with check (public.ve_negocio_id(negocio_id) and criado_por = auth.uid() and (public.pode('agenda', true) or public.pode('funil', true)));
drop policy compromissos_altera on public.compromissos;
create policy compromissos_altera on public.compromissos for update to authenticated
  using (public.ve_negocio_id(negocio_id) and (public.pode('agenda', true) or public.pode('funil', true)))
  with check (public.ve_negocio_id(negocio_id));

-- Avisos da tela inicial: quem publica passa a ser quem tem "editar" em avisos na matriz.
create or replace function public.publica_aviso() returns boolean
language sql stable security definer set search_path = public as $$
  select public.pode('avisos', true)
$$;
