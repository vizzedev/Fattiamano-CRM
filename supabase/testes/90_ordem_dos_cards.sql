-- DMC:    FTT-30-10-00-720A
-- Título: Comercial › Funil › Testes da ordem manual dos cards (banco)
-- Roda depois de 10, 50 e 60 e usa as pessoas e negócios criados lá.
\set ON_ERROR_STOP on
create function pg_temp.como(p uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', p::text, false);
$$;
do $$ begin
  if exists (select 1 from public.negocios where posicao is not null) then
    raise exception 'FALHA: negócio antigo ganhou posição sozinho'; end if;
end $$;
set role authenticated;
-- Ana (vendedora, edita o funil) reordena o próprio negócio
select pg_temp.como('00000000-0000-4000-8000-000000000003');
update public.negocios set posicao = 1500.5 where id = '00000000-0000-4000-8000-0000000000d2';
do $$ begin
  if (select posicao from public.negocios where id = '00000000-0000-4000-8000-0000000000d2') is distinct from 1500.5 then
    raise exception 'FALHA: vendedora não gravou a posição do próprio card'; end if;
end $$;
-- Bia (outra vendedora) não vê o negócio da Ana, então não mexe na posição dele
select pg_temp.como('00000000-0000-4000-8000-000000000004');
update public.negocios set posicao = 1 where id = '00000000-0000-4000-8000-0000000000d2';
reset role;
do $$ begin
  if (select posicao from public.negocios where id = '00000000-0000-4000-8000-0000000000d2') is distinct from 1500.5 then
    raise exception 'FALHA: outra vendedora mexeu na posição de um card que não é dela'; end if;
end $$;
set role authenticated;
-- Diretoria reordena qualquer card
select pg_temp.como('00000000-0000-4000-8000-000000000001');
update public.negocios set posicao = 10 where id = '00000000-0000-4000-8000-0000000000d2';
reset role;
do $$ begin
  if (select posicao from public.negocios where id = '00000000-0000-4000-8000-0000000000d2') is distinct from 10 then
    raise exception 'FALHA: a diretoria não gravou a posição'; end if;
end $$;
\echo 'OK: 90_ordem_dos_cards'
