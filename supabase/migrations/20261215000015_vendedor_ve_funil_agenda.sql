-- SNS 30-10 — Migração 15 (15/12/2026): vendedor vê o funil todo e todos veem a agenda.
--
-- Pedido do usuário (15/12): "inicialmente todos, ele pode filtrar só os seus" e "todos veem a agenda".
-- Ver é diferente de mexer: a LEITURA passa a usar le_negocio/le_cliente, que abrem para o vendedor
-- quando o parâmetro "vendedorVeTodoFunil" (configuracao.parametros, padrão: sim) está ligado. A ESCRITA
-- (políticas de alteração e funções do banco) continua em ve_negocio/ve_cliente: o vendedor só altera os
-- negócios dele. A agenda da loja sai por uma função que devolve só o necessário para o calendário.
-- Só muda funções e políticas de leitura; nenhum dado é alterado.

create or replace function public.vendedor_ve_todo_funil() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select case when jsonb_typeof(c.parametros -> 'vendedorVeTodoFunil') = 'boolean' then (c.parametros ->> 'vendedorVeTodoFunil')::boolean end
    from public.configuracao c where c.id = 1
  ), true)
$$;
revoke all on function public.vendedor_ve_todo_funil() from public;
grant execute on function public.vendedor_ve_todo_funil() to authenticated;

create or replace function public.le_negocio(n public.negocios) returns boolean
language sql stable security definer set search_path = public as $$
  select public.ve_negocio(n) or (public.papel_atual() = 'vendedor' and public.vendedor_ve_todo_funil())
$$;
revoke all on function public.le_negocio(public.negocios) from public;
grant execute on function public.le_negocio(public.negocios) to authenticated;

create or replace function public.le_negocio_id(p_negocio uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.negocios n where n.id = p_negocio and public.le_negocio(n))
$$;
revoke all on function public.le_negocio_id(uuid) from public;
grant execute on function public.le_negocio_id(uuid) to authenticated;

create or replace function public.le_cliente(p_cliente uuid, p_criado_por uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.ve_cliente(p_cliente, p_criado_por) or (public.papel_atual() = 'vendedor' and public.vendedor_ve_todo_funil())
$$;
revoke all on function public.le_cliente(uuid, uuid) from public;
grant execute on function public.le_cliente(uuid, uuid) to authenticated;

drop policy if exists negocios_le on public.negocios;
create policy negocios_le on public.negocios for select to authenticated using (public.le_negocio(negocios));
drop policy if exists clientes_le on public.clientes;
create policy clientes_le on public.clientes for select to authenticated using (public.le_cliente(id, criado_por));
drop policy if exists ambientes_le on public.ambientes;
create policy ambientes_le on public.ambientes for select to authenticated using (public.le_negocio_id(negocio_id));
drop policy if exists atividades_le on public.atividades;
create policy atividades_le on public.atividades for select to authenticated using (public.le_negocio_id(negocio_id));
drop policy if exists compromissos_le on public.compromissos;
create policy compromissos_le on public.compromissos for select to authenticated using (public.le_negocio_id(negocio_id));

-- Agenda da loja: todos os compromissos com data no intervalo, para quem vê a agenda (pode('agenda')).
-- Devolve o nome do cliente e da vendedora, e se a pessoa pode abrir o negócio (aberto = le_negocio).
create or replace function public.agenda_da_loja(p_inicio timestamp, p_fim timestamp)
returns table (
  id uuid, negocio_id uuid, tipo public.tipo_compromisso, status public.status_compromisso, inicio timestamp,
  duracao_min integer, local text, responsavel text, cliente text, vendedora text, aberto boolean
)
language sql stable security definer set search_path = public as $$
  select c.id, c.negocio_id, c.tipo, c.status, c.inicio, c.duracao_min, c.local, c.responsavel,
         coalesce(cl.nome, n.titulo), coalesce(v.nome, ''), public.le_negocio(n)
  from public.compromissos c
  join public.negocios n on n.id = c.negocio_id
  left join public.clientes cl on cl.id = n.cliente_id
  left join public.profissionais v on v.id = n.vendedora_id
  where public.pode('agenda')
    and n.situacao <> 'perdido'
    and c.inicio is not null and c.inicio >= p_inicio and c.inicio < p_fim
    and p_fim > p_inicio and p_fim - p_inicio <= interval '62 days'
  order by c.inicio
$$;
revoke all on function public.agenda_da_loja(timestamp, timestamp) from public;
grant execute on function public.agenda_da_loja(timestamp, timestamp) to authenticated;
