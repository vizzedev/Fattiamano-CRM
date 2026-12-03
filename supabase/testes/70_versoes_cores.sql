-- DMC:    FTT-30-90-00-720A
-- Título: Comercial › Promob › Testes das versões apresentadas e do catálogo de cores
-- Roda depois de 10, 50 e 60 e usa as pessoas criadas lá. Cada bloco falha (raise) se a regra não for cumprida.
\set ON_ERROR_STOP on
create function pg_temp.como(p uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', p::text, false);
$$;
select pg_temp.como('00000000-0000-4000-8000-000000000003');
insert into public.clientes (id, nome, telefone) values ('00000000-0000-4000-8000-0000000000b7', 'Cliente Versões', '67999990007');
insert into public.negocios (id, cliente_id, titulo, tipo, vendedora_id, captacao_id, pagamento)
  values ('00000000-0000-4000-8000-0000000000d7', '00000000-0000-4000-8000-0000000000b7', 'Versões', 'planejados',
          '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a1', '{}');
set role authenticated;

-- Ana (vendedora) importa duas vezes antes de apresentar: continua na R0
select pg_temp.como('00000000-0000-4000-8000-000000000003');
select public.importar_ambientes('00000000-0000-4000-8000-0000000000d7', '[{"ordem":1,"nome":"01. Cozinha","custoFabrica":1000},{"ordem":2,"nome":"02. Sala","custoFabrica":500,"ativo":false}]');
select public.importar_ambientes('00000000-0000-4000-8000-0000000000d7', '[{"ordem":1,"nome":"01. Cozinha","custoFabrica":1200},{"ordem":2,"nome":"02. Sala","custoFabrica":500,"ativo":false}]');
do $$ begin
  if (select versao_projeto from public.negocios where id = '00000000-0000-4000-8000-0000000000d7') <> 1 then raise exception 'FALHA: reimportar antes de apresentar abriu versão nova'; end if;
  if (select ativo from public.ambientes where negocio_id = '00000000-0000-4000-8000-0000000000d7' and nome = '02. Sala') then raise exception 'FALHA: ativo enviado foi ignorado'; end if;
  if not exists (select 1 from public.atividades where negocio_id = '00000000-0000-4000-8000-0000000000d7' and texto like 'Projeto R0 atualizado%') then raise exception 'FALHA: histórico não diz R0'; end if;
end $$;

-- Ninguém grava as versões direto
do $$ begin
  begin
    update public.negocios set versoes = '[{"versao":1}]' where id = '00000000-0000-4000-8000-0000000000d7';
    raise exception 'FALHA: versões gravadas direto';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Apresenta a R0; a próxima importação abre a R1; apresentar a R1 substitui a R0
select public.apresentar_versao('00000000-0000-4000-8000-0000000000d7', 3300);
do $$ declare v jsonb; begin
  select versoes into v from public.negocios where id = '00000000-0000-4000-8000-0000000000d7';
  if jsonb_array_length(v) <> 1 or v -> 0 ->> 'situacao' <> 'apresentada' or jsonb_array_length(v -> 0 -> 'ambientes') <> 1 then
    raise exception 'FALHA: foto da R0 errada: %', v; end if;
end $$;
select public.importar_ambientes('00000000-0000-4000-8000-0000000000d7', '[{"ordem":1,"nome":"01. Cozinha","custoFabrica":1100}]');
select public.apresentar_versao('00000000-0000-4000-8000-0000000000d7', 3025);
do $$ declare v jsonb; n integer; begin
  select versoes, versao_projeto into v, n from public.negocios where id = '00000000-0000-4000-8000-0000000000d7';
  if n <> 2 then raise exception 'FALHA: não abriu a R1 (versao_projeto = %)', n; end if;
  if v -> 0 ->> 'situacao' <> 'substituida' or v -> 1 ->> 'situacao' <> 'apresentada' or (v -> 1 ->> 'total')::numeric <> 3025 then
    raise exception 'FALHA: substituição errada: %', v; end if;
end $$;

-- Montador não vê o negócio: não apresenta
select pg_temp.como('00000000-0000-4000-8000-000000000005');
do $$ begin
  begin
    perform public.apresentar_versao('00000000-0000-4000-8000-0000000000d7', 10);
    raise exception 'FALHA: montador apresentou';
  exception when no_data_found or insufficient_privilege then null;
  end;
end $$;

-- Catálogo de cores: supervisão (editar) salva; vendedora (ver) não
select pg_temp.como('00000000-0000-4000-8000-000000000006');
select public.salvar_cores('[{"codigo":"CIN","nome":"Cinamomo","material":"MDP","fabricante":"","hex":"#946649","ativa":true}]');
do $$ begin
  if (select jsonb_array_length(cores) from public.configuracao) <> 1 then raise exception 'FALHA: catálogo não gravou'; end if;
end $$;
select pg_temp.como('00000000-0000-4000-8000-000000000003');
do $$ begin
  begin
    perform public.salvar_cores(null);
    raise exception 'FALHA: vendedora mudou o catálogo';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
\echo 'OK: 70_versoes_cores'
