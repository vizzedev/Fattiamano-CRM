-- DMC:    FTT-10-20-00-620A
-- Título: Identidade e acesso › Permissões › Gerente de projetos: vê o comercial, comanda a fila e o Promob
-- BREX:   FTT-00-00-00-022A
--
-- Lidera as projetistas: vê todo o comercial, distribui a fila de orçamentos, cuida do modelo do briefing,
-- do Promob e do catálogo de cores. A diretoria ajusta o resto na matriz (Usuários e acessos).

create or replace function public.papel_comercial() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.papel_atual() in ('diretoria', 'gerente_comercial', 'vendedor', 'projetista', 'gerente_projetos', 'supervisao_tecnica'), false)
$$;

create or replace function public.ve_todo_comercial() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.papel_atual() in ('diretoria', 'gerente_comercial', 'projetista', 'gerente_projetos', 'supervisao_tecnica'), false)
$$;

-- Pegar o pedido: para si mesmo; passar a outra pessoa: só a gestão (comercial, projetos ou supervisão técnica).
create or replace function public.proteger_projetista() returns trigger
language plpgsql set search_path = public as $$
begin
  if coalesce(current_setting('ftt.operacao', true), '') = 'sim' or new.projetista_id is not distinct from old.projetista_id or new.projetista_id is null then
    return new;
  end if;
  if public.papel_atual() in ('diretoria', 'gerente_comercial', 'gerente_projetos', 'supervisao_tecnica', 'vendedor') then
    return new;
  end if;
  if not exists (select 1 from public.profissionais where id = new.projetista_id and perfil_id = auth.uid()) then
    raise exception 'Você só pode pegar o pedido para você. Passar a outra pessoa é com a gestão.' using errcode = '42501';
  end if;
  return new;
end;
$$;

-- Matriz de partida do perfil (a mesma do app em src/features/10-acesso/20-permissoes/matriz.ts).
insert into public.permissoes (papel, recurso, nivel)
select papel::public.papel, recurso, nivel from (values
  ('gerente_projetos', 'funil', 'ver'), ('gerente_projetos', 'agenda', 'editar'), ('gerente_projetos', 'rotina', 'ver'),
  ('gerente_projetos', 'clientes', 'ver'), ('gerente_projetos', 'especificadores', 'ver'), ('gerente_projetos', 'mesa', 'ver'),
  ('gerente_projetos', 'orcamentos', 'ver'), ('gerente_projetos', 'fila', 'editar'), ('gerente_projetos', 'briefing', 'editar'),
  ('gerente_projetos', 'modelo_briefing', 'editar'), ('gerente_projetos', 'promob', 'editar'), ('gerente_projetos', 'cores', 'editar'),
  ('gerente_projetos', 'avisos', 'editar')
) as m (papel, recurso, nivel)
on conflict (papel, recurso) do nothing;
