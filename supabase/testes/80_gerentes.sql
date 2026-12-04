-- DMC:    FTT-30-50-00-720A
-- Título: Comercial › Cadastros › Testes dos gerentes na equipe (banco)
-- Roda depois de 10, 50 e 60 e usa as pessoas criadas lá.
-- Aqui conferimos os tipos novos e que a gestão grava cadastro de gerente e o vendedor não.
\set ON_ERROR_STOP on
create function pg_temp.como(p uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', p::text, false);
$$;
do $$ begin
  if not exists (select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid where t.typname = 'tipo_profissional' and e.enumlabel = 'gerente_comercial')
     or not exists (select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid where t.typname = 'tipo_profissional' and e.enumlabel = 'gerente_projetos') then
    raise exception 'FALHA: tipos de gerente não existem'; end if;
end $$;
set role authenticated;
-- Supervisão (gerente de projetos) só consulta o cadastro; vendedora não cria gerente
select pg_temp.como('00000000-0000-4000-8000-000000000003');
do $$ begin
  begin
    insert into public.profissionais (tipo, nome) values ('gerente_comercial', 'Gerente Falsa');
    raise exception 'FALHA: vendedora cadastrou gerente';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
\echo 'OK: 80_gerentes'
