-- DMC:    FTT-30-90-00-600A
-- Título: Comercial › Promob › Versões apresentadas do projeto (R0, R1…) e catálogo de cores
-- BREX:   FTT-00-00-00-022A
--
-- 1. negocios.versoes guarda a foto de cada versão apresentada ao cliente. A versão em aberto
--    (versao_projeto) só avança quando a atual já foi apresentada: importar de novo antes disso
--    continua na mesma versão.
-- 2. configuracao.cores guarda o catálogo de cores do Promob; nulo = cores de partida do app.
-- 3. importar_ambientes passa a respeitar o "ativo" enviado e escreve a versão como R0, R1…

alter table public.negocios
  add column versoes jsonb not null default '[]'::jsonb check (jsonb_typeof(versoes) = 'array');
comment on column public.negocios.versoes is 'SNS 30-90 — versões apresentadas: versao, situacao (apresentada|substituida), em, por, total, descontoPct, ambientes';

alter table public.configuracao
  add column cores jsonb check (cores is null or jsonb_typeof(cores) = 'array');
comment on column public.configuracao.cores is 'SNS 30-90 — catálogo de cores do Promob (codigo, nome, material, fabricante, hex, ativa); nulo = cores de partida';

-- A versão atual já foi apresentada ao cliente?
create or replace function public.versao_apresentada(n public.negocios) returns boolean
language sql stable set search_path = public as $$
  select exists (select 1 from jsonb_array_elements(n.versoes) v where (v ->> 'versao')::integer = n.versao_projeto);
$$;

create or replace function public.importar_ambientes(p_negocio uuid, p_ambientes jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare n public.negocios; qtd integer; nova integer;
begin
  select * into n from public.negocios where id = p_negocio for update;
  if n.id is null or not public.ve_negocio(n) then raise exception 'Negócio não encontrado.' using errcode = 'P0002'; end if;
  if not (public.pode('promob', true) or public.pode('mesa', true)) then
    raise exception 'Seu perfil não importa o projeto.' using errcode = '42501';
  end if;
  if n.contrato_numero is not null then raise exception 'Contrato já emitido: o projeto não pode ser trocado.' using errcode = '42501'; end if;
  if jsonb_typeof(p_ambientes) <> 'array' or jsonb_array_length(p_ambientes) > 60 then raise exception 'Lista de ambientes inválida.'; end if;
  delete from public.ambientes where negocio_id = p_negocio;
  insert into public.ambientes (negocio_id, ordem, nome, custo_fabrica, cor, puxador, ferragem, observacao, ativo)
  select p_negocio, (a ->> 'ordem')::integer, a ->> 'nome', (a ->> 'custoFabrica')::numeric,
         coalesce(a ->> 'cor', ''), coalesce(a ->> 'puxador', ''), coalesce(a ->> 'ferragem', ''), coalesce(a ->> 'observacao', ''),
         coalesce((a ->> 'ativo')::boolean, true)
  from jsonb_array_elements(p_ambientes) a;
  get diagnostics qtd = row_count;
  nova := case when n.versao_projeto = 0 or public.versao_apresentada(n) then n.versao_projeto + 1 else n.versao_projeto end;
  perform set_config('ftt.operacao', 'sim', true);
  update public.negocios set versao_projeto = nova, aprovacao_situacao = null, aprovacao_desconto_pct = null,
    aprovacao_decidido_por = null, aprovacao_motivo = null where id = p_negocio;
  perform set_config('ftt.operacao', '', true);
  insert into public.atividades (negocio_id, tipo, texto)
    values (p_negocio, 'projeto', format('Projeto R%s %s do PROMOB, %s ambientes.', nova - 1, case when nova = n.versao_projeto then 'atualizado' else 'importado' end, qtd));
  insert into public.auditoria (acao, detalhe) values ('Importação PROMOB', format('%s: %s ambientes (R%s)', n.titulo, qtd, nova - 1));
  return qtd;
end;
$$;

-- Marca a versão atual como apresentada ao cliente: guarda a foto dos ambientes e do valor.
-- As apresentadas antes viram "substituida". Apresentar de novo a mesma versão atualiza a foto.
create or replace function public.apresentar_versao(p_negocio uuid, p_total numeric) returns integer
language plpgsql security definer set search_path = public as $$
declare n public.negocios; foto jsonb; lista jsonb;
begin
  select * into n from public.negocios where id = p_negocio for update;
  if n.id is null or not public.ve_negocio(n) then raise exception 'Negócio não encontrado.' using errcode = 'P0002'; end if;
  if not (public.pode('mesa', true) or public.pode('funil', true)) then
    raise exception 'Seu perfil não marca a apresentação.' using errcode = '42501';
  end if;
  if n.versao_projeto = 0 then raise exception 'Importe o projeto antes de apresentar.'; end if;
  if p_total is null or p_total <= 0 or p_total > 100000000 then raise exception 'Valor da versão inválido.'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('nome', a.nome, 'custoFabrica', a.custo_fabrica, 'cor', a.cor, 'puxador', a.puxador,
           'ferragem', a.ferragem, 'observacao', a.observacao) order by a.ordem), '[]'::jsonb)
    into foto from public.ambientes a where a.negocio_id = p_negocio and a.ativo;
  if jsonb_array_length(foto) = 0 then raise exception 'O negócio não tem ambientes.'; end if;
  select coalesce(jsonb_agg(case when v ->> 'situacao' = 'apresentada' then jsonb_set(v, '{situacao}', '"substituida"') else v end), '[]'::jsonb)
    into lista from jsonb_array_elements(n.versoes) v where (v ->> 'versao')::integer <> n.versao_projeto;
  lista := lista || jsonb_build_array(jsonb_build_object(
    'versao', n.versao_projeto, 'situacao', 'apresentada', 'em', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'por', coalesce((select nome from public.perfis where id = auth.uid()), ''), 'total', round(p_total, 2),
    'descontoPct', n.desconto_pct, 'ambientes', foto));
  perform set_config('ftt.operacao', 'sim', true);
  update public.negocios set versoes = lista where id = p_negocio;
  perform set_config('ftt.operacao', '', true);
  insert into public.atividades (negocio_id, tipo, texto)
    values (p_negocio, 'projeto', format('Orçamento R%s apresentado: R$ %s.', n.versao_projeto - 1, to_char(round(p_total, 2), 'FM999G999G990D00')));
  insert into public.auditoria (acao, detalhe) values ('Versão apresentada', format('%s: R%s', n.titulo, n.versao_projeto - 1));
  return n.versao_projeto;
end;
$$;

-- Catálogo de cores: quem edita "cores" salva a lista inteira.
create or replace function public.salvar_cores(p_cores jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.pode('cores', true) then
    raise exception 'Seu perfil não muda o catálogo de cores.' using errcode = '42501';
  end if;
  if p_cores is not null and (jsonb_typeof(p_cores) <> 'array' or jsonb_array_length(p_cores) > 500) then
    raise exception 'Catálogo de cores inválido.';
  end if;
  update public.configuracao set cores = p_cores where id = 1;
  insert into public.auditoria (acao, detalhe) values ('Catálogo de cores', format('%s cores', coalesce(jsonb_array_length(p_cores), 0)));
end;
$$;

-- A coluna versoes só muda pelas funções acima.
create or replace function public.proteger_versoes() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_setting('ftt.operacao', true) = 'sim' then return new; end if;
  if new.versoes is distinct from old.versoes then
    raise exception 'As versões apresentadas só mudam pelo botão "Apresentado".' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger negocios_proteger_versoes before update on public.negocios
  for each row execute function public.proteger_versoes();

revoke all on function public.apresentar_versao(uuid, numeric), public.salvar_cores(jsonb) from public;
grant execute on function public.apresentar_versao(uuid, numeric), public.salvar_cores(jsonb) to authenticated;
grant execute on function public.versao_apresentada(public.negocios) to authenticated;

notify pgrst, 'reload schema';
