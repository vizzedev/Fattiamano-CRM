-- DMC:    FTT-30-40-50-720A
-- Título: Comercial › Clientes › Testes do endereço em partes (banco)
\set ON_ERROR_STOP on
create function pg_temp.como(p uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', p::text, false);
$$;
set role authenticated;
select pg_temp.como('00000000-0000-4000-8000-000000000003');
update public.clientes set endereco_partes = '{"cep":"79046-048","logradouro":"Rua A","numero":"1","complemento":"","bairro":"B","cidade":"Campo Grande","uf":"MS"}'::jsonb,
  endereco = 'Rua A, nº 1, B, Campo Grande/MS, CEP 79046-048' where id = '00000000-0000-4000-8000-0000000000b1';
do $$ begin
  update public.clientes set endereco_obra_partes = '"texto"'::jsonb where id = '00000000-0000-4000-8000-0000000000b1';
  raise exception 'FALHA: aceitou partes que não são objeto';
exception when check_violation then null; end $$;
reset role;
do $$ begin
  if (select endereco_partes ->> 'cidade' from public.clientes where id = '00000000-0000-4000-8000-0000000000b1') is distinct from 'Campo Grande' then
    raise exception 'FALHA: vendedora não gravou as partes do endereço do próprio cliente'; end if;
end $$;
\echo 'OK: 92_endereco_em_partes'
