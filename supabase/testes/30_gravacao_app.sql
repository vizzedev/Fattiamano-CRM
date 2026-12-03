-- DMC:    FTT-30-00-70-720A
-- Título: Comercial › Banco › Testes das gravações que o app faz (mesmos comandos do PostgREST)
-- O app grava com upsert (insert ... on conflict do update) e insert simples no histórico e na auditoria.
-- Roda depois de 10 e 20 e usa as pessoas criadas lá. Cada bloco falha (raise) se a regra não for cumprida.
\set ON_ERROR_STOP on
create function pg_temp.como(p uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', p::text, false);
$$;
set role authenticated;

-- Ana (vendedora) cadastra um lead: cliente e negócio com ids gerados no app
select pg_temp.como('00000000-0000-4000-8000-000000000003');
insert into public.clientes (id, tipo_pessoa, nome, telefone, email, documento, endereco, endereco_obra, origem)
  values ('00000000-0000-4000-8000-0000000000e1', 'pf', 'Lead do App', '67999991111', '', '', '', '', 'instagram')
  on conflict (id) do update set nome = excluded.nome, telefone = excluded.telefone;
insert into public.negocios (id, cliente_id, titulo, tipo, etapa, status, situacao, vendedora_id, captacao_tipo, captacao_id, rt_pct,
    proximo_contato, ultimo_contato, desconto_pct, pagamento, bloqueio_proxima_acao)
  values ('00000000-0000-4000-8000-0000000000e2', '00000000-0000-4000-8000-0000000000e1', 'Lead do App', 'planejados', 'lead', 'novo', 'aberto',
    '00000000-0000-4000-8000-0000000000a1', 'vendedora', '00000000-0000-4000-8000-0000000000a1', 10, current_date, current_date, 0, '{"entradaVezes":1}', '')
  on conflict (id) do update set titulo = excluded.titulo;
insert into public.atividades (id, negocio_id, data, tipo, texto)
  values ('00000000-0000-4000-8000-0000000000e3', '00000000-0000-4000-8000-0000000000e2', now(), 'sistema', 'Lead cadastrado.');
insert into public.auditoria (acao, detalhe) values ('Novo lead', 'Lead do App (planejados).');

do $$ begin
  if (select autor_nome from public.atividades where id = '00000000-0000-4000-8000-0000000000e3') <> 'Ana' then
    raise exception 'FALHA: autor do histórico não veio do perfil'; end if;
end $$;

-- Ana edita o cliente pelo mesmo upsert
insert into public.clientes (id, tipo_pessoa, nome, telefone, email, documento, endereco, endereco_obra, origem)
  values ('00000000-0000-4000-8000-0000000000e1', 'pf', 'Lead do App Editado', '67999991111', 'lead@exemplo', '', '', '', 'instagram')
  on conflict (id) do update set nome = excluded.nome, email = excluded.email;
do $$ begin
  if (select nome from public.clientes where id = '00000000-0000-4000-8000-0000000000e1') <> 'Lead do App Editado' then
    raise exception 'FALHA: upsert do cliente não alterou'; end if;
end $$;

-- Agenda a visita (upsert do compromisso) e move para Visita (update do negócio)
insert into public.compromissos (id, negocio_id, tipo, status, inicio, duracao_min, local, responsavel, observacao)
  values ('00000000-0000-4000-8000-0000000000e4', '00000000-0000-4000-8000-0000000000e2', 'visita', 'agendado', '2026-12-10T15:00:00', 60, 'Loja', 'Ana', '')
  on conflict (id) do update set status = excluded.status, inicio = excluded.inicio;
update public.negocios set etapa = 'visita', status = null where id = '00000000-0000-4000-8000-0000000000e2';
insert into public.compromissos (id, negocio_id, tipo, status, inicio, duracao_min, local, responsavel, observacao)
  values ('00000000-0000-4000-8000-0000000000e4', '00000000-0000-4000-8000-0000000000e2', 'visita', 'realizado', '2026-12-10T15:00:00', 60, 'Loja', 'Ana', '')
  on conflict (id) do update set status = excluded.status, inicio = excluded.inicio;
do $$ begin
  if (select count(*) from public.atividades where negocio_id = '00000000-0000-4000-8000-0000000000e2' and texto like 'Visita:%') <> 2 then
    raise exception 'FALHA: o banco não registrou o histórico do agendamento'; end if;
end $$;

-- Bloqueio do card pela gravação direta
update public.negocios set bloqueio_motivo = 'Aguardando cliente', bloqueio_previsao = current_date + 5, bloqueio_proxima_acao = 'Ligar'
  where id = '00000000-0000-4000-8000-0000000000e2';

-- O histórico não pode ser alterado depois de gravado
do $$ declare qtd integer; begin
  update public.atividades set texto = 'adulterado' where id = '00000000-0000-4000-8000-0000000000e3';
  get diagnostics qtd = row_count;
  if qtd <> 0 then raise exception 'FALHA: histórico foi alterado'; end if;
end $$;

-- Bia (outra vendedora) não vê nem altera o negócio da Ana
select pg_temp.como('00000000-0000-4000-8000-000000000004');
do $$ declare qtd integer; begin
  if exists (select 1 from public.negocios where id = '00000000-0000-4000-8000-0000000000e2') then
    raise exception 'FALHA: Bia vê o negócio da Ana'; end if;
  update public.negocios set titulo = 'x' where id = '00000000-0000-4000-8000-0000000000e2';
  get diagnostics qtd = row_count;
  if qtd <> 0 then raise exception 'FALHA: Bia alterou o negócio da Ana'; end if;
end $$;

-- Ana não altera os parâmetros da loja; a diretoria altera
select pg_temp.como('00000000-0000-4000-8000-000000000003');
do $$ declare qtd integer; begin
  update public.configuracao set prazos = '{}' where id = 1;
  get diagnostics qtd = row_count;
  if qtd <> 0 then raise exception 'FALHA: vendedora alterou a configuração'; end if;
end $$;
select pg_temp.como('00000000-0000-4000-8000-000000000001');
update public.configuracao set responsaveis = responsaveis || '{"lead": "gerente_comercial"}' where id = 1;
do $$ begin
  if (select responsaveis ->> 'lead' from public.configuracao) <> 'gerente_comercial' then
    raise exception 'FALHA: diretoria não alterou os responsáveis'; end if;
end $$;

reset role;
select 'TESTES DA GRAVAÇÃO DO APP PASSARAM' as resultado;
