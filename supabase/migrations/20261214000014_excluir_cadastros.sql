-- DMC:    FTT-30-40-00-620A
-- Título: Comercial › Clientes › Excluir cliente, negócio e arquiteto/indicador (gestão) e telefone opcional
-- BREX:   FTT-00-00-00-022A
--
-- Pedido do usuário (14/12): gerente e diretoria podem excluir clientes e arquitetos, também
-- a partir do card do Kanban, sempre com confirmação na tela. A exclusão vai por funções do
-- banco, que conferem o papel, apagam junto o que depende (ambientes, histórico, agenda) e
-- registram na auditoria. Negócio com contrato emitido só a diretoria exclui. Arquiteto ou
-- indicador que ainda está em algum negócio não é excluído (troque nos negócios ou desative).
--
-- Também: o telefone do cliente passa a poder ficar vazio (a importação em lote trouxe
-- clientes sem telefone). A tela continua pedindo o telefone ao criar ou editar.
--
-- Só acrescenta funções e afrouxa uma regra: nenhum tipo muda, pode rodar antes ou depois do
-- deploy. Idempotente.

alter table public.clientes drop constraint if exists clientes_telefone_check;
alter table public.clientes add constraint clientes_telefone_check
  check (telefone = '' or char_length(telefone) between 8 and 30);

create or replace function public.excluir_negocio(p_negocio uuid) returns void
language plpgsql security definer set search_path = public as $$
declare n public.negocios; v_cliente text;
begin
  if not public.gestao_comercial() then
    raise exception 'Só a gerência e a diretoria excluem negócios.' using errcode = '42501';
  end if;
  select * into n from public.negocios where id = p_negocio for update;
  if n.id is null then raise exception 'Negócio não encontrado.' using errcode = 'P0002'; end if;
  if n.contrato_numero is not null and public.papel_atual() <> 'diretoria' then
    raise exception 'Negócio com contrato emitido: só a diretoria exclui.' using errcode = '42501';
  end if;
  select nome into v_cliente from public.clientes where id = n.cliente_id;
  delete from public.negocios where id = p_negocio;
  insert into public.auditoria (acao, detalhe)
  values ('Negócio excluído', format('%s (%s)%s', coalesce(v_cliente, n.titulo), n.tipo,
    case when n.contrato_numero is null then '' else ', contrato ' || n.contrato_numero end));
end;
$$;

create or replace function public.excluir_cliente(p_cliente uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_nome text; v_negocios integer;
begin
  if not public.gestao_comercial() then
    raise exception 'Só a gerência e a diretoria excluem clientes.' using errcode = '42501';
  end if;
  select nome into v_nome from public.clientes where id = p_cliente for update;
  if v_nome is null then raise exception 'Cliente não encontrado.' using errcode = 'P0002'; end if;
  if public.papel_atual() <> 'diretoria'
     and exists (select 1 from public.negocios where cliente_id = p_cliente and contrato_numero is not null) then
    raise exception 'Cliente com contrato emitido: só a diretoria exclui.' using errcode = '42501';
  end if;
  delete from public.negocios where cliente_id = p_cliente;
  get diagnostics v_negocios = row_count;
  delete from public.clientes where id = p_cliente;
  insert into public.auditoria (acao, detalhe)
  values ('Cliente excluído', format('%s, com %s negócio(s)', v_nome, v_negocios));
end;
$$;

create or replace function public.excluir_profissional(p_profissional uuid) returns void
language plpgsql security definer set search_path = public as $$
declare p public.profissionais; v_uso integer;
begin
  if not public.gestao_comercial() then
    raise exception 'Só a gerência e a diretoria excluem cadastros.' using errcode = '42501';
  end if;
  select * into p from public.profissionais where id = p_profissional for update;
  if p.id is null then raise exception 'Cadastro não encontrado.' using errcode = 'P0002'; end if;
  if p.tipo not in ('arquiteto', 'indicador') or (p.tipo = 'indicador' and p.nome = 'Diretoria') then
    raise exception 'Só arquitetos e indicadores são excluídos aqui.' using errcode = '42501';
  end if;
  select count(*) into v_uso from public.negocios
  where arquiteto_id = p_profissional or captacao_id = p_profissional;
  if v_uso > 0 then
    raise exception '% está em % negócio(s): troque nesses negócios ou desative o cadastro.', p.nome, v_uso using errcode = '23503';
  end if;
  delete from public.profissionais where id = p_profissional;
  insert into public.auditoria (acao, detalhe) values ('Profissional excluído', format('%s (%s)', p.nome, p.tipo));
end;
$$;

revoke all on function public.excluir_negocio(uuid) from public;
revoke all on function public.excluir_cliente(uuid) from public;
revoke all on function public.excluir_profissional(uuid) from public;
grant execute on function public.excluir_negocio(uuid) to authenticated;
grant execute on function public.excluir_cliente(uuid) to authenticated;
grant execute on function public.excluir_profissional(uuid) to authenticated;
