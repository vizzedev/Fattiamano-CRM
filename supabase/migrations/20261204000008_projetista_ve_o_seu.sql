-- DMC:    FTT-30-80-00-610A
-- Título: Comercial › Fila e briefing › Projetista vê só os negócios que a gerente de projetos passou para ele
-- BREX:   FTT-00-00-00-022A
--
-- Antes, o projetista via o comercial inteiro e pegava pedidos da fila para si.
-- Agora quem distribui é a gestão (gerente de projetos, gerente comercial e diretoria);
-- o projetista vê só os negócios em que é o projetista (pelo cadastro da equipe ligado ao login),
-- com os clientes, ambientes, atividades e compromissos desses negócios.

-- Quem vê todo o comercial: diretoria e os dois gerentes.
create or replace function public.ve_todo_comercial() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.papel_atual() in ('diretoria', 'gerente_comercial', 'supervisao_tecnica'), false)
$$;

-- Cadastro de projetista ligado ao login de quem está usando.
create or replace function public.projetista_atual() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.profissionais where perfil_id = auth.uid() and tipo = 'projetista' limit 1
$$;
revoke all on function public.projetista_atual() from public;
grant execute on function public.projetista_atual() to authenticated;

create or replace function public.ve_negocio(n public.negocios) returns boolean
language sql stable security definer set search_path = public as $$
  select public.ve_todo_comercial()
      or (public.papel_atual() = 'vendedor' and (n.vendedora_id = public.vendedora_atual() or n.criado_por = auth.uid()))
      or (public.papel_atual() = 'projetista' and n.projetista_id is not null and n.projetista_id = public.projetista_atual())
$$;

create or replace function public.ve_cliente(p_cliente uuid, p_criado_por uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.ve_todo_comercial()
      or (public.papel_atual() = 'vendedor' and (
            p_criado_por = auth.uid()
            or exists (select 1 from public.negocios n where n.cliente_id = p_cliente and n.vendedora_id = public.vendedora_atual())))
      or (public.papel_atual() = 'projetista' and
            exists (select 1 from public.negocios n where n.cliente_id = p_cliente and n.projetista_id = public.projetista_atual()))
$$;

-- Distribuir o pedido (pôr, trocar ou tirar o projetista) é só da gestão e do vendedor que pede.
create or replace function public.proteger_projetista() returns trigger
language plpgsql set search_path = public as $$
begin
  if coalesce(current_setting('ftt.operacao', true), '') = 'sim' or new.projetista_id is not distinct from old.projetista_id then
    return new;
  end if;
  if public.papel_atual() in ('diretoria', 'gerente_comercial', 'supervisao_tecnica', 'vendedor') then
    return new;
  end if;
  raise exception 'Quem distribui os projetos é a gerente de projetos.' using errcode = '42501';
end;
$$;
