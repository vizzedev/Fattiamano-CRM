-- DMC:    FTT-10-20-00-730A
-- Título: Identidade e acesso › Permissões › Testes do perfil Gerente de projetos
-- Roda depois de 10. Cada bloco falha (raise) se a regra não for cumprida.
\set ON_ERROR_STOP on
create function pg_temp.como(p uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', p::text, false);
$$;
insert into auth.users values ('00000000-0000-4000-8000-000000000008', 'gp@exemplo');
insert into public.perfis (id, nome, papel) values ('00000000-0000-4000-8000-000000000008', 'Gerente de Projetos', 'gerente_projetos');
set role authenticated;

select pg_temp.como('00000000-0000-4000-8000-000000000008');
do $$ begin
  if not public.papel_comercial() or not public.ve_todo_comercial() then raise exception 'FALHA: gerente de projetos fora do comercial'; end if;
  if not public.pode('fila', true) or not public.pode('modelo_briefing', true) then raise exception 'FALHA: gerente de projetos sem a fila ou o modelo'; end if;
  if public.pode('mesa', true) or public.pode('aprovacoes') then raise exception 'FALHA: gerente de projetos mexe na mesa ou aprova desconto'; end if;
  if (select count(*) from public.clientes) = 0 then raise exception 'FALHA: gerente de projetos não vê os clientes'; end if;
end $$;
reset role;
\echo 'OK: 80_gerente_projetos'
