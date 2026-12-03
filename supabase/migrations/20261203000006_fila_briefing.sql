-- DMC:    FTT-30-80-00-600A
-- Título: Comercial › Fila e briefing › Pedido de orçamento, briefing do cliente e modelo do briefing
-- BREX:   FTT-00-00-00-022A
--
-- O pedido e o briefing moram no negócio (jsonb); o modelo do briefing, na configuração da loja.
-- Quem só cuida da fila e do briefing (ex.: supervisão técnica com o funil em "ver") consegue gravar
-- pedido, briefing e projetista, mas nenhum outro dado do negócio.

alter table public.negocios
  add column pedido jsonb check (pedido is null or jsonb_typeof(pedido) = 'object'),
  add column briefing jsonb check (briefing is null or (jsonb_typeof(briefing) = 'object' and pg_column_size(briefing) < 200000));
comment on column public.negocios.pedido is 'SNS 30-80 — pedido de orçamento: descricao, prazo, pedidoPor, pedidoEm';
comment on column public.negocios.briefing is 'SNS 30-80 — respostas do briefing: gerais, ambientes, atualizadoPor, atualizadoEm';

alter table public.configuracao
  add column modelo_briefing jsonb check (modelo_briefing is null or jsonb_typeof(modelo_briefing) = 'object');
comment on column public.configuracao.modelo_briefing is 'SNS 30-80 — perguntas do briefing; nulo = modelo de partida do app';

-- Quem tem "editar" na fila ou no briefing também grava o negócio (o gatilho abaixo limita as colunas).
drop policy negocios_altera on public.negocios;
create policy negocios_altera on public.negocios for update to authenticated
  using (public.ve_negocio(negocios) and (public.pode('funil', true) or public.pode('mesa', true) or public.pode('fila', true) or public.pode('briefing', true)))
  with check (public.ve_negocio(negocios));

create or replace function public.proteger_fila() returns trigger
language plpgsql set search_path = public as $$
declare livres constant text[] := array['pedido', 'briefing', 'projetista_id', 'updated_at'];
begin
  -- Operações do próprio banco (importação, contrato, aprovação) e quem edita funil ou mesa passam direto.
  if coalesce(current_setting('ftt.operacao', true), '') = 'sim' or public.pode('funil', true) or public.pode('mesa', true) then
    return new;
  end if;
  if (to_jsonb(new) - livres) is distinct from (to_jsonb(old) - livres) then
    raise exception 'Seu perfil só mexe na fila e no briefing deste negócio.' using errcode = '42501';
  end if;
  if new.briefing is distinct from old.briefing and not public.pode('briefing', true) then
    raise exception 'Seu perfil não edita o briefing.' using errcode = '42501';
  end if;
  if (new.pedido is distinct from old.pedido or new.projetista_id is distinct from old.projetista_id) and not public.pode('fila', true) then
    raise exception 'Seu perfil não mexe na fila de orçamentos.' using errcode = '42501';
  end if;
  return new;
end;
$$;

-- Pegar o pedido: para si mesmo; passar a outra pessoa: só a gestão (comercial ou supervisão técnica).
create or replace function public.proteger_projetista() returns trigger
language plpgsql set search_path = public as $$
begin
  if coalesce(current_setting('ftt.operacao', true), '') = 'sim' or new.projetista_id is not distinct from old.projetista_id or new.projetista_id is null then
    return new;
  end if;
  if public.papel_atual() in ('diretoria', 'gerente_comercial', 'supervisao_tecnica', 'vendedor') then
    return new;
  end if;
  if not exists (select 1 from public.profissionais where id = new.projetista_id and perfil_id = auth.uid()) then
    raise exception 'Você só pode pegar o pedido para você. Passar a outra pessoa é com a gestão.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger negocios_proteger_fila before update on public.negocios
  for each row execute function public.proteger_fila();
create trigger negocios_proteger_projetista before update on public.negocios
  for each row execute function public.proteger_projetista();

-- O modelo do briefing é de quem tem "editar" no modelo (não precisa poder mudar os parâmetros da loja).
create or replace function public.salvar_modelo_briefing(p_modelo jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.pode('modelo_briefing', true) then
    raise exception 'Seu perfil não altera o modelo do briefing.' using errcode = '42501';
  end if;
  if p_modelo is not null and (jsonb_typeof(p_modelo) <> 'object' or jsonb_typeof(p_modelo -> 'gerais') <> 'array' or jsonb_typeof(p_modelo -> 'porAmbiente') <> 'array') then
    raise exception 'Modelo do briefing inválido.';
  end if;
  update public.configuracao set modelo_briefing = p_modelo where id = 1;
  insert into public.auditoria (acao, detalhe)
    values ('Modelo do briefing', case when p_modelo is null then 'Voltou ao modelo de partida.' else 'Perguntas do briefing alteradas.' end);
end;
$$;
revoke all on function public.salvar_modelo_briefing(jsonb) from public;
grant execute on function public.salvar_modelo_briefing(jsonb) to authenticated;
