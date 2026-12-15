-- SNS 30-60 — Migração 16 (15/12/2026): termo aditivo ligado ao contrato principal.
--
-- Pedido do usuário (15/12): um negócio novo do mesmo endereço da obra pode virar termo aditivo de um
-- contrato já emitido. O aditivo recebe o número do principal com -A1, -A2… (não consome o próximo número
-- de contrato) e guarda o negócio principal em contrato_principal_id. Só a função emitir_contrato define
-- esse campo, como os outros dados do contrato. Nenhum dado existente muda.

alter table public.negocios add column if not exists contrato_principal_id uuid references public.negocios (id) on delete restrict;
comment on column public.negocios.contrato_principal_id is 'Termo aditivo: negócio que tem o contrato principal (mesmo endereço da obra)';
create index if not exists negocios_contrato_principal on public.negocios (contrato_principal_id) where contrato_principal_id is not null;

-- O vínculo com o contrato principal também só muda por dentro de emitir_contrato.
create or replace function public.proteger_contrato_principal() returns trigger
language plpgsql set search_path = public as $$
begin
  if coalesce(current_setting('ftt.operacao', true), '') = 'sim' then return new; end if;
  if tg_op = 'INSERT' and new.contrato_principal_id is not null then
    raise exception 'O aditivo só é definido pela função emitir_contrato.' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and new.contrato_principal_id is distinct from old.contrato_principal_id then
    raise exception 'O aditivo só é definido pela função emitir_contrato.' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists negocios_proteger_principal on public.negocios;
create trigger negocios_proteger_principal before insert or update on public.negocios
  for each row execute function public.proteger_contrato_principal();

-- Endereço comparável: sem acento, minúsculo, só letras e números.
create or replace function public.endereco_comparavel(p text) returns text
language sql immutable set search_path = public as $$
  select btrim(regexp_replace(lower(translate(coalesce(p, ''),
    'ÁÀÂÃÄáàâãäÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñ',
    'AAAAAaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn')), '[^a-z0-9]+', ' ', 'g'))
$$;

-- A versão anterior (só p_negocio) sai; a nova aceita o contrato principal, opcional.
drop function if exists public.emitir_contrato(uuid);
create or replace function public.emitir_contrato(p_negocio uuid, p_principal uuid default null) returns text
language plpgsql security definer set search_path = public as $$
declare n public.negocios; c public.clientes; pr public.negocios; numero text; prox integer; liberado boolean; seq integer;
begin
  select * into n from public.negocios where id = p_negocio for update;
  if n.id is null or not public.ve_negocio(n) then raise exception 'Negócio não encontrado.' using errcode = 'P0002'; end if;
  if n.contrato_numero is not null then return n.contrato_numero; end if;
  if not exists (select 1 from public.ambientes where negocio_id = p_negocio and ativo) then raise exception 'O negócio não tem ambientes.'; end if;
  liberado := public.papel_aprova('vendedor', n.desconto_pct)
    or public.papel_aprova(public.papel_atual(), n.desconto_pct)
    or (n.aprovacao_situacao = 'aprovada' and n.aprovacao_desconto_pct >= n.desconto_pct);
  if not liberado then raise exception 'O desconto ainda não foi aprovado.' using errcode = '42501'; end if;
  if not public.pagamento_liberado(n) then
    raise exception 'O pagamento está fora do padrão e ainda não foi aprovado pela gerência ou pela diretoria.' using errcode = '42501';
  end if;
  select * into c from public.clientes where id = n.cliente_id;
  if c.documento = '' or c.endereco = '' or c.endereco_obra = '' or c.email = '' then
    raise exception 'Cadastro do cliente incompleto para o contrato.';
  end if;

  if p_principal is null then
    update public.configuracao set proximo_contrato = proximo_contrato + 1 where id = 1 returning proximo_contrato - 1 into prox;
    numero := lpad(prox::text, 5, '0') || '/' || extract(year from now())::text;
  else
    -- Principal: contrato emitido, não é aditivo, do mesmo cliente ou do mesmo endereço da obra.
    select * into pr from public.negocios where id = p_principal for update;
    if pr.id is null or pr.contrato_numero is null or pr.contrato_principal_id is not null then
      raise exception 'Contrato principal não encontrado.' using errcode = 'P0002';
    end if;
    if pr.cliente_id <> n.cliente_id and public.endereco_comparavel((select endereco_obra from public.clientes where id = pr.cliente_id))
         <> public.endereco_comparavel(c.endereco_obra) then
      raise exception 'O aditivo precisa ser do mesmo cliente ou do mesmo endereço da obra do contrato principal.' using errcode = '42501';
    end if;
    select count(*) + 1 into seq from public.negocios where contrato_principal_id = p_principal;
    numero := pr.contrato_numero || '-A' || seq::text;
  end if;

  perform set_config('ftt.operacao', 'sim', true);
  update public.negocios set contrato_numero = numero, contrato_emitido_em = now(), contrato_emitido_por = public.nome_atual(),
    contrato_principal_id = p_principal, etapa = 'contrato', status = null
  where id = p_negocio;
  perform set_config('ftt.operacao', '', true);
  insert into public.atividades (negocio_id, tipo, texto)
    values (p_negocio, 'sistema', format(case when p_principal is null then 'Contrato %s emitido.' else 'Termo aditivo %s emitido.' end, numero));
  insert into public.auditoria (acao, detalhe)
    values (case when p_principal is null then 'Contrato emitido' else 'Termo aditivo emitido' end, format('Contrato %s — %s', numero, n.titulo));
  return numero;
end;
$$;
revoke all on function public.emitir_contrato(uuid, uuid) from public;
grant execute on function public.emitir_contrato(uuid, uuid) to authenticated;
