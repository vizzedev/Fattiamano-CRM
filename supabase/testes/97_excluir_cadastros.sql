-- DMC:    FTT-30-40-00-730A
-- Título: Comercial › Clientes › Testes da exclusão de cliente, negócio e arquiteto (banco)
-- Roda depois de 10 e usa as pessoas criadas lá (Diretora, Gerente, Ana vendedora, Arq. Teste).
\set ON_ERROR_STOP on
create function pg_temp.como(p uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', p::text, false);
$$;
-- Cliente sem telefone agora é aceito (importação em lote).
insert into public.clientes (id, nome, telefone, criado_por) values
  ('00000000-0000-4000-8000-000000000971', 'Sem telefone', '', '00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000972', 'Com contrato', '67999990001', '00000000-0000-4000-8000-000000000001');
do $$ begin
  insert into public.clientes (nome, telefone, criado_por) values ('Curto', '123', '00000000-0000-4000-8000-000000000001');
  raise exception 'FALHA: aceitou telefone com 3 caracteres';
exception when check_violation then null; end $$;
insert into public.profissionais (id, tipo, nome) values ('00000000-0000-4000-8000-000000000975', 'arquiteto', 'Arq. Livre');
insert into public.negocios (id, cliente_id, titulo, tipo, vendedora_id, captacao_tipo, captacao_id, arquiteto_id, pagamento, criado_por) values
  ('00000000-0000-4000-8000-000000000973', '00000000-0000-4000-8000-000000000971', 'Sem telefone', 'planejados', '00000000-0000-4000-8000-0000000000a1',
   'arquiteto', '00000000-0000-4000-8000-0000000000a3', '00000000-0000-4000-8000-0000000000a3', '{}', '00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000974', '00000000-0000-4000-8000-000000000972', 'Com contrato', 'planejados', '00000000-0000-4000-8000-0000000000a1',
   'vendedora', '00000000-0000-4000-8000-0000000000a1', null, '{}', '00000000-0000-4000-8000-000000000001');
insert into public.atividades (negocio_id, tipo, texto) values ('00000000-0000-4000-8000-000000000973', 'sistema', 'x');
select set_config('ftt.operacao', 'sim', false);
update public.negocios set contrato_numero = '09999/2026' where id = '00000000-0000-4000-8000-000000000974';
select set_config('ftt.operacao', '', false);

set role authenticated;
-- Vendedora não exclui nada.
select pg_temp.como('00000000-0000-4000-8000-000000000003');
do $$ begin
  perform public.excluir_cliente('00000000-0000-4000-8000-000000000971');
  raise exception 'FALHA: vendedora excluiu cliente';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.excluir_profissional('00000000-0000-4000-8000-000000000975');
  raise exception 'FALHA: vendedora excluiu arquiteto';
exception when insufficient_privilege then null; end $$;
-- Nem apaga direto (não há política de delete).
delete from public.clientes where id = '00000000-0000-4000-8000-000000000971';
-- Gerente: arquiteto em uso não sai; livre sai; equipe não sai; contrato não sai.
select pg_temp.como('00000000-0000-4000-8000-000000000002');
do $$ begin
  perform public.excluir_profissional('00000000-0000-4000-8000-0000000000a3');
  raise exception 'FALHA: excluiu arquiteto em uso';
exception when foreign_key_violation then null; end $$;
do $$ begin
  perform public.excluir_profissional('00000000-0000-4000-8000-0000000000a1');
  raise exception 'FALHA: excluiu vendedora pelo cadastro';
exception when insufficient_privilege then null; end $$;
select public.excluir_profissional('00000000-0000-4000-8000-000000000975');
do $$ begin
  perform public.excluir_negocio('00000000-0000-4000-8000-000000000974');
  raise exception 'FALHA: gerente excluiu negócio com contrato';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.excluir_cliente('00000000-0000-4000-8000-000000000972');
  raise exception 'FALHA: gerente excluiu cliente com contrato';
exception when insufficient_privilege then null; end $$;
-- Gerente exclui o cliente sem contrato, com o negócio e o histórico.
select public.excluir_cliente('00000000-0000-4000-8000-000000000971');
-- Diretoria exclui o negócio com contrato; o cliente fica.
select pg_temp.como('00000000-0000-4000-8000-000000000001');
select public.excluir_negocio('00000000-0000-4000-8000-000000000974');
reset role;
do $$ begin
  if exists (select 1 from public.clientes where id = '00000000-0000-4000-8000-000000000971') then raise exception 'FALHA: cliente ficou'; end if;
  if exists (select 1 from public.atividades where negocio_id = '00000000-0000-4000-8000-000000000973') then raise exception 'FALHA: histórico ficou'; end if;
  if exists (select 1 from public.profissionais where id = '00000000-0000-4000-8000-000000000975') then raise exception 'FALHA: arquiteto livre ficou'; end if;
  if not exists (select 1 from public.clientes where id = '00000000-0000-4000-8000-000000000972') then raise exception 'FALHA: cliente do negócio excluído sumiu'; end if;
  if exists (select 1 from public.negocios where id = '00000000-0000-4000-8000-000000000974') then raise exception 'FALHA: negócio com contrato ficou'; end if;
  if (select count(*) from public.auditoria where acao in ('Cliente excluído', 'Negócio excluído', 'Profissional excluído')) <> 3 then raise exception 'FALHA: auditoria'; end if;
end $$;
delete from public.clientes where id = '00000000-0000-4000-8000-000000000972';
