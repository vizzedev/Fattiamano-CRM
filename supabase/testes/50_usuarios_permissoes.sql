-- DMC:    FTT-10-20-00-720A
-- Título: Identidade e acesso › Usuários e permissões › Testes da matriz de permissões e da troca de senha
-- Roda depois de 10 e usa as pessoas criadas lá. Cada bloco falha (raise) se a regra não for cumprida.
\set ON_ERROR_STOP on
create function pg_temp.como(p uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', p::text, false);
$$;
set role authenticated;

-- Diretoria pode tudo, mesmo sem linha na matriz
select pg_temp.como('00000000-0000-4000-8000-000000000001');
do $$ begin
  if not public.pode('usuarios', true) then raise exception 'FALHA: diretoria sem permissão'; end if;
  if (select count(*) from public.permissoes) < 40 then raise exception 'FALHA: diretoria não lê a matriz toda'; end if;
end $$;

-- Diretoria muda a matriz, mas não a linha da própria diretoria
update public.permissoes set nivel = 'ver' where papel = 'vendedor' and recurso = 'especificadores';
do $$ begin
  begin
    insert into public.permissoes (papel, recurso, nivel) values ('diretoria', 'funil', 'nenhum');
    raise exception 'FALHA: diretoria gravou linha da diretoria';
  exception when insufficient_privilege or check_violation then null;
  end;
end $$;

-- Vendedora: lê só as próprias linhas, segue a matriz e não muda nada nela
select pg_temp.como('00000000-0000-4000-8000-000000000003');
do $$ begin
  if exists (select 1 from public.permissoes where papel <> 'vendedor') then raise exception 'FALHA: vendedora leu a matriz dos outros'; end if;
  if not public.pode('funil', true) then raise exception 'FALHA: vendedora sem funil'; end if;
  if public.pode('aprovacoes') then raise exception 'FALHA: vendedora vê aprovações'; end if;
  if public.pode('especificadores', true) then raise exception 'FALHA: matriz alterada não valeu'; end if;
  begin
    insert into public.profissionais (tipo, nome) values ('arquiteto', 'Arq. Sem Permissão');
    raise exception 'FALHA: vendedora cadastrou sem permissão de editar especificadores';
  exception when insufficient_privilege then null;
  end;
end $$;
update public.permissoes set nivel = 'editar' where papel = 'vendedor' and recurso = 'funil';
update public.perfis set papel = 'diretoria' where id = '00000000-0000-4000-8000-000000000003';
do $$ begin
  if (select papel from public.perfis where id = '00000000-0000-4000-8000-000000000003') <> 'vendedor' then
    raise exception 'FALHA: vendedora mudou o próprio papel'; end if;
end $$;

-- Troca de senha: a própria pessoa tira a marca, sem mexer em mais nada
reset role;
update public.perfis set trocar_senha = true where id = '00000000-0000-4000-8000-000000000003';
set role authenticated;
select pg_temp.como('00000000-0000-4000-8000-000000000003');
select public.senha_trocada();
do $$ begin
  if (select trocar_senha from public.perfis where id = '00000000-0000-4000-8000-000000000003') then
    raise exception 'FALHA: marca de senha provisória continuou'; end if;
end $$;

-- Montador e quem não tem perfil não podem nada do comercial
select pg_temp.como('00000000-0000-4000-8000-000000000005');
do $$ begin
  if public.pode('funil') then raise exception 'FALHA: montador vê o funil'; end if;
end $$;
select pg_temp.como('00000000-0000-4000-8000-0000000000ff');
do $$ begin
  if public.pode('funil') then raise exception 'FALHA: sem perfil vê o funil'; end if;
end $$;

-- Supervisão técnica: funil só "ver" — não cria negócio nem cliente
reset role;
insert into auth.users values ('00000000-0000-4000-8000-000000000006', 'sup@exemplo');
insert into public.perfis (id, nome, papel) values ('00000000-0000-4000-8000-000000000006', 'Supervisão', 'supervisao_tecnica');
set role authenticated;
select pg_temp.como('00000000-0000-4000-8000-000000000006');
do $$ begin
  if (select count(*) from public.negocios) = 0 then raise exception 'FALHA: supervisão não vê o funil'; end if;
  begin
    insert into public.clientes (nome, telefone) values ('Cliente Sup', '67999990001');
    raise exception 'FALHA: supervisão criou cliente com "ver"';
  exception when insufficient_privilege then null;
  end;
end $$;
do $$ begin
  begin
    update public.negocios set titulo = 'Mudado pela supervisão';
  exception when insufficient_privilege then null;
  end;
  if exists (select 1 from public.negocios where titulo = 'Mudado pela supervisão') then raise exception 'FALHA: supervisão alterou negócio'; end if;
end $$;

reset role;
\echo 'OK: 50_usuarios_permissoes'
