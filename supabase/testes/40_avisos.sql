-- DMC:    FTT-00-40-30-720A
-- Título: Núcleo › Início › Testes de permissão do mural de avisos
-- Roda depois de 10 e usa as pessoas criadas lá. Cada bloco falha (raise) se a regra não for cumprida.
\set ON_ERROR_STOP on
create function pg_temp.como(p uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', p::text, false);
$$;
set role authenticated;

-- Diretora publica; autor e criador vêm da sessão, mesmo que o app mande outro nome
select pg_temp.como('00000000-0000-4000-8000-000000000001');
insert into public.avisos (id, titulo, texto, tom, fixado, autor)
  values ('00000000-0000-4000-8000-0000000000f1', 'Reunião segunda', 'Pauta da semana', 'importante', true, 'Outra pessoa');
do $$ begin
  if (select autor from public.avisos where id = '00000000-0000-4000-8000-0000000000f1') <> 'Diretora' then
    raise exception 'FALHA: autor do aviso não veio do perfil'; end if;
end $$;

-- Ana (vendedora) lê, mas não publica nem arquiva
select pg_temp.como('00000000-0000-4000-8000-000000000003');
do $$ begin
  if (select count(*) from public.avisos) <> 1 then raise exception 'FALHA: vendedora não vê o aviso'; end if;
  begin
    insert into public.avisos (titulo) values ('Aviso da Ana');
    raise exception 'FALHA: vendedora publicou aviso';
  exception when insufficient_privilege then null;
  end;
end $$;
update public.avisos set ativo = false where id = '00000000-0000-4000-8000-0000000000f1';
do $$ begin
  if not (select ativo from public.avisos where id = '00000000-0000-4000-8000-0000000000f1') then
    raise exception 'FALHA: vendedora arquivou aviso'; end if;
end $$;

-- Gerente arquiva; ninguém sem perfil ativo lê
select pg_temp.como('00000000-0000-4000-8000-000000000002');
update public.avisos set ativo = false where id = '00000000-0000-4000-8000-0000000000f1';
select pg_temp.como('00000000-0000-4000-8000-000000000003');
do $$ begin
  if (select count(*) from public.avisos) <> 0 then raise exception 'FALHA: aviso arquivado continua visível'; end if;
end $$;
select pg_temp.como('00000000-0000-4000-8000-0000000000ff');
do $$ begin
  if (select count(*) from public.avisos) <> 0 then raise exception 'FALHA: usuário sem perfil leu avisos'; end if;
end $$;

reset role;
\echo 'OK: 40_avisos'
