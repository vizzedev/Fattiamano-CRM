-- DMC:    FTT-30-00-00-700B
-- Título: Comercial › Banco › Testes das permissões e das operações do comercial
-- Cada bloco falha (raise) se a regra não for cumprida.
\set ON_ERROR_STOP on
insert into auth.users values
  ('00000000-0000-4000-8000-000000000001', 'dir@exemplo'), ('00000000-0000-4000-8000-000000000002', 'ger@exemplo'),
  ('00000000-0000-4000-8000-000000000003', 'ana@exemplo'), ('00000000-0000-4000-8000-000000000004', 'bia@exemplo'),
  ('00000000-0000-4000-8000-000000000005', 'mon@exemplo');
insert into public.perfis (id, nome, papel) values
  ('00000000-0000-4000-8000-000000000001', 'Diretora', 'diretoria'), ('00000000-0000-4000-8000-000000000002', 'Gerente', 'gerente_comercial'),
  ('00000000-0000-4000-8000-000000000003', 'Ana', 'vendedor'), ('00000000-0000-4000-8000-000000000004', 'Bia', 'vendedor'),
  ('00000000-0000-4000-8000-000000000005', 'Montador', 'montador');
insert into public.contas_bancarias (id, apelido, banco, conta) values ('00000000-0000-4000-8000-0000000000c1', 'Fábrica', '000 - Teste', '1');
insert into public.profissionais (id, tipo, nome, perfil_id) values
  ('00000000-0000-4000-8000-0000000000a1', 'vendedora', 'Ana', '00000000-0000-4000-8000-000000000003'),
  ('00000000-0000-4000-8000-0000000000a2', 'vendedora', 'Bia', '00000000-0000-4000-8000-000000000004'),
  ('00000000-0000-4000-8000-0000000000a3', 'arquiteto', 'Arq. Teste', null);

create function pg_temp.como(p uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', p::text, false);
$$;

-- Ana (vendedora) cria cliente e negócio
set role authenticated;
select pg_temp.como('00000000-0000-4000-8000-000000000003');
insert into public.clientes (id, nome, telefone) values ('00000000-0000-4000-8000-0000000000b1', 'Cliente da Ana', '67999990000');
insert into public.negocios (id, cliente_id, titulo, tipo, vendedora_id, captacao_id, pagamento)
  values ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000b1', 'Cozinha', 'planejados',
          '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a1', '{}');
do $$ begin
  if (select count(*) from public.negocios) <> 1 then raise exception 'Ana deveria ver 1 negócio'; end if;
end $$;
-- Ana não cria negócio em nome da Bia
do $$ begin
  begin
    insert into public.negocios (cliente_id, titulo, tipo, vendedora_id, captacao_id, pagamento)
      values ('00000000-0000-4000-8000-0000000000b1', 'X', 'soltos', '00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000a2', '{}');
    raise exception 'FALHA: Ana criou negócio da Bia';
  exception when insufficient_privilege then null;
  end;
end $$;
-- Ana não aprova o próprio desconto direto na tabela
update public.negocios set desconto_pct = 9 where id = '00000000-0000-4000-8000-0000000000d1';
do $$ begin
  begin
    update public.negocios set aprovacao_situacao = 'aprovada', aprovacao_desconto_pct = 9 where id = '00000000-0000-4000-8000-0000000000d1';
    raise exception 'FALHA: aprovação direta';
  exception when insufficient_privilege then null;
  end;
end $$;
-- Ana importa ambientes, pede aprovação e não consegue decidir
select public.importar_ambientes('00000000-0000-4000-8000-0000000000d1', '[{"ordem":1,"nome":"01. Cozinha","custoFabrica":10000}]');
select public.pedir_aprovacao('00000000-0000-4000-8000-0000000000d1');
do $$ begin
  begin
    perform public.decidir_aprovacao('00000000-0000-4000-8000-0000000000d1', true);
    raise exception 'FALHA: vendedora aprovou 9%%';
  exception when insufficient_privilege then null;
  end;
end $$;
-- Ana não emite contrato sem aprovação
do $$ begin
  begin
    perform public.emitir_contrato('00000000-0000-4000-8000-0000000000d1');
    raise exception 'FALHA: contrato sem aprovação';
  exception when insufficient_privilege then null;
  end;
end $$;
-- Ana não lê auditoria nem altera parâmetros
do $$ begin
  if (select count(*) from public.auditoria) <> 0 then raise exception 'FALHA: vendedora leu auditoria'; end if;
end $$;
update public.configuracao set proximo_contrato = 1;
do $$ begin
  if (select proximo_contrato from public.configuracao) <> 24 then raise exception 'FALHA: vendedora mudou parâmetros'; end if;
end $$;

-- Bia (outra vendedora) não vê nada da Ana
select pg_temp.como('00000000-0000-4000-8000-000000000004');
do $$ begin
  if (select count(*) from public.negocios) <> 0 then raise exception 'FALHA: Bia viu negócio da Ana'; end if;
  if (select count(*) from public.clientes) <> 0 then raise exception 'FALHA: Bia viu cliente da Ana'; end if;
  if (select count(*) from public.ambientes) <> 0 then raise exception 'FALHA: Bia viu ambientes da Ana'; end if;
end $$;

-- Montador não vê o comercial
select pg_temp.como('00000000-0000-4000-8000-000000000005');
do $$ begin
  if (select count(*) from public.negocios) + (select count(*) from public.profissionais) + (select count(*) from public.configuracao) <> 0 then
    raise exception 'FALHA: montador viu o comercial'; end if;
end $$;

-- Gerente vê tudo e aprova 9%
select pg_temp.como('00000000-0000-4000-8000-000000000002');
do $$ begin
  if (select count(*) from public.negocios) <> 1 then raise exception 'FALHA: gerente não vê o negócio'; end if;
end $$;
select public.decidir_aprovacao('00000000-0000-4000-8000-0000000000d1', true);
do $$ begin
  if (select aprovacao_situacao from public.negocios) <> 'aprovada' then raise exception 'FALHA: aprovação não gravou'; end if;
  if (select count(*) from public.auditoria) < 3 then raise exception 'FALHA: auditoria incompleta'; end if;
end $$;

-- Ana: cadastro incompleto impede contrato; completo libera e numera
select pg_temp.como('00000000-0000-4000-8000-000000000003');
do $$ begin
  begin
    perform public.emitir_contrato('00000000-0000-4000-8000-0000000000d1');
    raise exception 'FALHA: contrato com cadastro incompleto';
  exception when raise_exception then
    if sqlerrm not like 'Cadastro%' then raise; end if;
  end;
end $$;
update public.clientes set documento = '000.000.001-91', endereco = 'Rua A', endereco_obra = 'Rua B', email = 'c@exemplo.com';
do $$ declare num text; begin
  num := public.emitir_contrato('00000000-0000-4000-8000-0000000000d1');
  if num <> '00024/' || extract(year from now())::text then raise exception 'FALHA: número %', num; end if;
end $$;
-- Contrato emitido trava desconto
do $$ begin
  begin
    update public.negocios set desconto_pct = 20 where id = '00000000-0000-4000-8000-0000000000d1';
    raise exception 'FALHA: desconto mudou após contrato';
  exception when insufficient_privilege then null;
  end;
end $$;
-- Subir desconto derruba a aprovação (num negócio novo)
insert into public.negocios (id, cliente_id, titulo, tipo, vendedora_id, captacao_id, pagamento, desconto_pct)
  values ('00000000-0000-4000-8000-0000000000d2', '00000000-0000-4000-8000-0000000000b1', 'Sala', 'planejados',
          '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a1', '{}', 8);
select public.pedir_aprovacao('00000000-0000-4000-8000-0000000000d2');
select pg_temp.como('00000000-0000-4000-8000-000000000002');
select public.decidir_aprovacao('00000000-0000-4000-8000-0000000000d2', true);
select pg_temp.como('00000000-0000-4000-8000-000000000003');
update public.negocios set desconto_pct = 12 where id = '00000000-0000-4000-8000-0000000000d2';
do $$ begin
  if (select aprovacao_situacao from public.negocios where id = '00000000-0000-4000-8000-0000000000d2') is not null then
    raise exception 'FALHA: aprovação continuou após subir o desconto'; end if;
end $$;
-- Gerente não aprova 20% (diretoria)
update public.negocios set desconto_pct = 20 where id = '00000000-0000-4000-8000-0000000000d2';
select public.pedir_aprovacao('00000000-0000-4000-8000-0000000000d2');
select pg_temp.como('00000000-0000-4000-8000-000000000002');
do $$ begin
  begin
    perform public.decidir_aprovacao('00000000-0000-4000-8000-0000000000d2', true);
    raise exception 'FALHA: gerente aprovou 20%%';
  exception when insufficient_privilege then null;
  end;
end $$;
select pg_temp.como('00000000-0000-4000-8000-000000000001');
select public.decidir_aprovacao('00000000-0000-4000-8000-0000000000d2', true);
reset role;
select 'TODOS OS TESTES PASSARAM' as resultado;
