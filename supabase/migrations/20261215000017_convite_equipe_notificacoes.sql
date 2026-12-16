-- SNS 30-10 / 00-50 — Migração 17 (15/12/2026): convite de equipe no negócio e avisos no sino.
--
-- Pedido do usuário (15/12): a gerência comercial (e a diretoria) convida vendedores e projetistas para
-- participar de um negócio. O convidado recebe o aviso no sino; ao entrar no negócio, a gerência é avisada
-- de quem ocupou o quê. Depois de aceitar, o convidado altera o negócio conforme as permissões do perfil
-- dele (matriz). Antes de aceitar, só vê. Comissão do convidado: fica para depois.

create table public.negocio_participantes (
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  perfil_id uuid not null references public.perfis (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 160),
  funcao text not null check (funcao in ('vendedor', 'projetista')),
  convidado_por uuid not null default auth.uid() references public.perfis (id),
  convidado_por_nome text not null default '',
  convidado_em timestamptz not null default now(),
  aceito_em timestamptz,
  primary key (negocio_id, perfil_id)
);
comment on table public.negocio_participantes is 'SNS 30-10 — equipe convidada para um negócio (vendedor ou projetista)';
create index negocio_participantes_perfil on public.negocio_participantes (perfil_id);

create table public.notificacoes (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references public.perfis (id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 400),
  link text not null default '' check (char_length(link) <= 300),
  lida boolean not null default false,
  created_at timestamptz not null default now()
);
comment on table public.notificacoes is 'SNS 00-50 — avisos pessoais do sino (convites, quem entrou em qual negócio)';
create index notificacoes_perfil on public.notificacoes (perfil_id, created_at desc);

-- Participação aceita: entra na regra de quem altera o negócio. Convite em aberto: só leitura.
create or replace function public.participa_do_negocio(p_negocio uuid, p_aceito boolean) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.negocio_participantes p
    where p.negocio_id = p_negocio and p.perfil_id = auth.uid() and (not p_aceito or p.aceito_em is not null)
  )
$$;
revoke all on function public.participa_do_negocio(uuid, boolean) from public;
grant execute on function public.participa_do_negocio(uuid, boolean) to authenticated;

create or replace function public.ve_negocio(n public.negocios) returns boolean
language sql stable security definer set search_path = public as $$
  select public.ve_todo_comercial()
      or (public.papel_atual() = 'vendedor' and (n.vendedora_id = public.vendedora_atual() or n.criado_por = auth.uid()))
      or (public.papel_atual() = 'projetista' and n.projetista_id is not null and n.projetista_id = public.projetista_atual())
      or public.participa_do_negocio(n.id, true)
$$;

create or replace function public.le_negocio(n public.negocios) returns boolean
language sql stable security definer set search_path = public as $$
  select public.ve_negocio(n)
      or (public.papel_atual() = 'vendedor' and public.vendedor_ve_todo_funil())
      or public.participa_do_negocio(n.id, false)
$$;

create or replace function public.le_cliente(p_cliente uuid, p_criado_por uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.ve_cliente(p_cliente, p_criado_por)
      or (public.papel_atual() = 'vendedor' and public.vendedor_ve_todo_funil())
      or exists (select 1 from public.negocios n join public.negocio_participantes p on p.negocio_id = n.id
                 where n.cliente_id = p_cliente and p.perfil_id = auth.uid())
$$;

alter table public.negocio_participantes enable row level security;
alter table public.notificacoes enable row level security;
-- Quem lê o negócio vê a equipe dele; o convidado vê os próprios convites. Gravar, só pelas funções.
create policy participantes_le on public.negocio_participantes for select to authenticated
  using (perfil_id = auth.uid() or public.le_negocio_id(negocio_id));
-- Cada um lê os próprios avisos; marcar como lido vai pela função.
create policy notificacoes_le on public.notificacoes for select to authenticated using (perfil_id = auth.uid());

create or replace function public.notificar(p_perfil uuid, p_texto text, p_link text) returns void
language sql security definer set search_path = public as $$
  insert into public.notificacoes (perfil_id, texto, link) values (p_perfil, left(p_texto, 400), left(coalesce(p_link, ''), 300))
$$;
revoke all on function public.notificar(uuid, text, text) from public;

create or replace function public.convidar_para_negocio(p_negocio uuid, p_perfil uuid, p_funcao text) returns void
language plpgsql security definer set search_path = public as $$
declare n public.negocios; pe public.perfis; rotulo text;
begin
  if not public.gestao_comercial() then raise exception 'Só a gerência comercial e a diretoria convidam.' using errcode = '42501'; end if;
  select * into n from public.negocios where id = p_negocio;
  if n.id is null then raise exception 'Negócio não encontrado.' using errcode = 'P0002'; end if;
  select * into pe from public.perfis where id = p_perfil and ativo;
  if pe.id is null or pe.papel::text not in ('vendedor', 'projetista') then
    raise exception 'Convide um vendedor ou projetista com login ativo.' using errcode = '22023';
  end if;
  if p_funcao not in ('vendedor', 'projetista') then raise exception 'Função inválida.' using errcode = '22023'; end if;
  insert into public.negocio_participantes (negocio_id, perfil_id, nome, funcao, convidado_por, convidado_por_nome)
    values (p_negocio, p_perfil, pe.nome, p_funcao, auth.uid(), coalesce(public.nome_atual(), ''))
    on conflict (negocio_id, perfil_id) do update set funcao = excluded.funcao, convidado_por = excluded.convidado_por,
      convidado_por_nome = excluded.convidado_por_nome, convidado_em = now(), aceito_em = null;
  rotulo := case p_funcao when 'vendedor' then 'vendedor(a)' else 'projetista' end;
  perform public.notificar(p_perfil, format('%s convidou você para o negócio "%s" como %s.', coalesce(public.nome_atual(), 'A gerência'), n.titulo, rotulo),
    '/comercial/negocios/' || p_negocio::text);
  insert into public.atividades (negocio_id, tipo, texto) values (p_negocio, 'sistema', format('%s convidado(a) como %s.', pe.nome, rotulo));
end;
$$;

create or replace function public.aceitar_convite(p_negocio uuid) returns void
language plpgsql security definer set search_path = public as $$
declare p public.negocio_participantes; n public.negocios; rotulo text; texto text; g record;
begin
  select * into p from public.negocio_participantes where negocio_id = p_negocio and perfil_id = auth.uid() for update;
  if p.negocio_id is null then raise exception 'Convite não encontrado.' using errcode = 'P0002'; end if;
  if p.aceito_em is not null then return; end if;
  update public.negocio_participantes set aceito_em = now() where negocio_id = p_negocio and perfil_id = auth.uid();
  select * into n from public.negocios where id = p_negocio;
  rotulo := case p.funcao when 'vendedor' then 'vendedor(a)' else 'projetista' end;
  texto := format('%s entrou no negócio "%s" como %s.', p.nome, n.titulo, rotulo);
  -- Avisa quem convidou e toda a gerência comercial ("quem ocupou o quê").
  for g in select id from public.perfis where ativo and (id = p.convidado_por or papel = 'gerente_comercial') loop
    perform public.notificar(g.id, texto, '/comercial/negocios/' || p_negocio::text);
  end loop;
  insert into public.atividades (negocio_id, tipo, texto) values (p_negocio, 'sistema', texto);
end;
$$;

create or replace function public.remover_participante(p_negocio uuid, p_perfil uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.gestao_comercial() then raise exception 'Só a gerência comercial e a diretoria tiram alguém do negócio.' using errcode = '42501'; end if;
  delete from public.negocio_participantes where negocio_id = p_negocio and perfil_id = p_perfil;
end;
$$;

create or replace function public.marcar_notificacoes_lidas(p_ids uuid[]) returns void
language sql security definer set search_path = public as $$
  update public.notificacoes set lida = true where perfil_id = auth.uid() and id = any(p_ids)
$$;

-- Lista para o convite: vendedores e projetistas com login ativo (só a gestão pede).
create or replace function public.equipe_para_convite() returns table (id uuid, nome text, papel text)
language sql stable security definer set search_path = public as $$
  select p.id, p.nome, p.papel::text from public.perfis p
  where public.gestao_comercial() and p.ativo and p.papel::text in ('vendedor', 'projetista')
  order by p.nome
$$;

revoke all on function public.convidar_para_negocio(uuid, uuid, text), public.aceitar_convite(uuid), public.remover_participante(uuid, uuid),
  public.marcar_notificacoes_lidas(uuid[]), public.equipe_para_convite() from public;
grant execute on function public.convidar_para_negocio(uuid, uuid, text), public.aceitar_convite(uuid), public.remover_participante(uuid, uuid),
  public.marcar_notificacoes_lidas(uuid[]), public.equipe_para_convite() to authenticated;
grant select on public.negocio_participantes, public.notificacoes to authenticated;
