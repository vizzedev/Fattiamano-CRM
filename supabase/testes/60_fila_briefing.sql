-- DMC:    FTT-30-80-00-720A
-- Título: Comercial › Fila e briefing › Testes do pedido de orçamento, do briefing e do modelo
-- Roda depois de 10 e 50 e usa as pessoas criadas lá. Cada bloco falha (raise) se a regra não for cumprida.
\set ON_ERROR_STOP on
create function pg_temp.como(p uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', p::text, false);
$$;
insert into auth.users values ('00000000-0000-4000-8000-000000000007', 'leo@exemplo');
insert into public.perfis (id, nome, papel) values ('00000000-0000-4000-8000-000000000007', 'Léo', 'projetista');
insert into public.profissionais (id, tipo, nome, perfil_id) values
  ('00000000-0000-4000-8000-0000000000e1', 'projetista', 'Léo', '00000000-0000-4000-8000-000000000007'),
  ('00000000-0000-4000-8000-0000000000e2', 'projetista', 'Outra Projetista', null);
set role authenticated;

-- Ana (vendedora) pede o orçamento no próprio negócio
select pg_temp.como('00000000-0000-4000-8000-000000000003');
update public.negocios set pedido = '{"descricao":"Sala e varanda","prazo":"2026-12-20","pedidoPor":"Ana","pedidoEm":"2026-12-03T12:00:00Z"}'
  where id = '00000000-0000-4000-8000-0000000000d2';
do $$ begin
  if (select pedido ->> 'descricao' from public.negocios where id = '00000000-0000-4000-8000-0000000000d2') <> 'Sala e varanda' then
    raise exception 'FALHA: pedido não gravou'; end if;
end $$;

-- Léo (projetista) não vê o pedido sem dono: quem distribui é a gerente de projetos
select pg_temp.como('00000000-0000-4000-8000-000000000007');
do $$ begin
  if exists (select 1 from public.negocios where id = '00000000-0000-4000-8000-0000000000d2') then
    raise exception 'FALHA: projetista viu negócio que não foi passado para ele'; end if;
end $$;

-- Supervisão passa para o Léo; aí ele vê o negócio e o cliente, mas não repassa
select pg_temp.como('00000000-0000-4000-8000-000000000006');
update public.negocios set projetista_id = '00000000-0000-4000-8000-0000000000e1' where id = '00000000-0000-4000-8000-0000000000d2';
select pg_temp.como('00000000-0000-4000-8000-000000000007');
do $$ begin
  if (select count(*) from public.negocios) <> 1 then raise exception 'FALHA: projetista vê negócios que não são dele'; end if;
  if not exists (select 1 from public.clientes c join public.negocios n on n.cliente_id = c.id) then
    raise exception 'FALHA: projetista não vê o cliente do próprio negócio'; end if;
  if (select count(*) from public.clientes) <> 1 then raise exception 'FALHA: projetista vê clientes de outros negócios'; end if;
  begin
    update public.negocios set projetista_id = '00000000-0000-4000-8000-0000000000e2' where id = '00000000-0000-4000-8000-0000000000d2';
    raise exception 'FALHA: projetista passou o pedido para outra pessoa';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Supervisão (funil só "ver"): passa o pedido, preenche o briefing, mas não muda outros dados
select pg_temp.como('00000000-0000-4000-8000-000000000006');
update public.negocios set projetista_id = '00000000-0000-4000-8000-0000000000e2',
  briefing = '{"gerais":{"led":true},"ambientes":[],"atualizadoPor":"Supervisão","atualizadoEm":"2026-12-03T13:00:00Z"}'
  where id = '00000000-0000-4000-8000-0000000000d2';
do $$ begin
  if (select projetista_id from public.negocios where id = '00000000-0000-4000-8000-0000000000d2') <> '00000000-0000-4000-8000-0000000000e2' then
    raise exception 'FALHA: supervisão não passou o pedido'; end if;
  perform set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000007', false);
  if exists (select 1 from public.negocios) then raise exception 'FALHA: projetista ainda vê o negócio repassado'; end if;
  perform set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000006', false);
  begin
    update public.negocios set briefing = '{}', desconto_pct = 1 where id = '00000000-0000-4000-8000-0000000000d2';
    raise exception 'FALHA: supervisão mudou o desconto junto com o briefing';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Modelo do briefing: supervisão (editar) salva; vendedora (sem) não
select public.salvar_modelo_briefing('{"gerais":[],"porAmbiente":[]}');
do $$ begin
  if (select modelo_briefing from public.configuracao) is null then raise exception 'FALHA: modelo não gravou'; end if;
end $$;
select pg_temp.como('00000000-0000-4000-8000-000000000003');
do $$ begin
  begin
    perform public.salvar_modelo_briefing(null);
    raise exception 'FALHA: vendedora mudou o modelo do briefing';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Funções do banco (importação) seguem funcionando para quem só vê o funil
select pg_temp.como('00000000-0000-4000-8000-000000000006');
select public.importar_ambientes('00000000-0000-4000-8000-0000000000d2', '[{"ordem":1,"nome":"01. Sala","custoFabrica":5000}]');

reset role;
\echo 'OK: 60_fila_briefing'
