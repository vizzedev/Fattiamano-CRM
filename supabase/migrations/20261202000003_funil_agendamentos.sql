-- DMC:    FTT-30-00-00-610A
-- Título: Comercial › Banco › Funil de 9 etapas, agendamentos por status, responsável por etapa e bloqueio do card
-- BREX:   FTT-00-00-00-022A
--
-- Muda o banco do comercial para o funil que está no ar:
--   etapas lead, visita, briefing, projeto, apresentacao, ajustes, negociacao, contrato, nutricao;
--   agendamentos (visita, briefing, apresentação) numa tabela própria, com status;
--   status manual da etapa no negócio, data de entrada na etapa, prazo do projeto e data da assinatura;
--   quem cuida de cada etapa na configuração;
--   bloqueio do card (vindo do app da equipe): motivo, previsão e próxima ação.
-- A etapa "contrato" só é alcançada pela função emitir_contrato.

-- ---------------------------------------------------------------- etapas novas
create type public.etapa_funil as enum (
  'lead', 'visita', 'briefing', 'projeto', 'apresentacao', 'ajustes', 'negociacao', 'contrato', 'nutricao'
);

alter table public.negocios alter column etapa drop default;
alter table public.negocios alter column etapa type public.etapa_funil using (
  case etapa::text
    when 'contato' then 'lead'
    when 'projeto' then 'projeto'
    when 'apresentacao' then 'apresentacao'
    when 'reapresentacao' then 'apresentacao'
    when 'alteracao' then 'ajustes'
    when 'devolutiva' then 'negociacao'
    when 'envio_proposta' then 'negociacao'
    when 'retorno' then 'negociacao'
    when 'fechamento' then 'contrato'
    when 'congelado' then 'nutricao'
  end
)::public.etapa_funil;
alter table public.negocios alter column etapa set default 'lead';
drop type public.etapa_negocio;

-- Móveis soltos não passam por briefing, projeto, apresentação nem ajustes.
alter table public.negocios add constraint negocios_etapa_do_tipo
  check (tipo = 'planejados' or etapa in ('lead', 'visita', 'negociacao', 'contrato', 'nutricao'));

-- ---------------------------------------------------------------- status e datas da etapa
alter table public.negocios
  add column etapa_desde timestamptz not null default now(),
  add column status text check (status in ('novo', 'em_contato', 'qualificado', 'em_desenvolvimento', 'pronto', 'em_revisao', 'versao_pronta', 'aguardando')),
  add column prazo_projeto date,
  add column assinado_em date,
  add column bloqueio_motivo text check (bloqueio_motivo in (
    'Aguardando cliente', 'Aguardando aprovação do projeto', 'Aguardando medida ou informação', 'Aguardando pagamento',
    'Aguardando fábrica', 'Aguardando disponibilidade da obra', 'Aguardando material', 'Aguardando correção técnica', 'Outro')),
  add column bloqueio_previsao date,
  add column bloqueio_proxima_acao text not null default '' check (char_length(bloqueio_proxima_acao) <= 300);

create index negocios_etapa on public.negocios (etapa) where situacao = 'aberto';

-- Ao trocar de etapa, a data de entrada é renovada (base do alerta de parado).
create or replace function public.renovar_etapa_desde() returns trigger
language plpgsql as $$
begin
  if new.etapa is distinct from old.etapa then
    new.etapa_desde := now();
  end if;
  return new;
end;
$$;
create trigger negocios_etapa_desde before update on public.negocios
  for each row execute function public.renovar_etapa_desde();

-- ---------------------------------------------------------------- agendamentos
create type public.tipo_compromisso as enum ('visita', 'briefing', 'apresentacao');
create type public.status_compromisso as enum (
  'a_agendar', 'agendado', 'confirmado', 'remarcado', 'realizado', 'nao_compareceu', 'cancelado'
);

create table public.compromissos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  tipo public.tipo_compromisso not null,
  status public.status_compromisso not null default 'a_agendar',
  inicio timestamp, -- horário da loja (America/Campo_Grande); vazio enquanto não há data
  duracao_min integer not null default 60 check (duracao_min between 15 and 480),
  local text not null default '' check (char_length(local) <= 200),
  responsavel text not null default '' check (char_length(responsavel) <= 120),
  responsavel_id uuid references public.perfis (id) on delete set null,
  observacao text not null default '' check (char_length(observacao) <= 1000),
  criado_por uuid not null default auth.uid() references public.perfis (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status = 'a_agendar' or inicio is not null)
);
comment on table public.compromissos is 'SNS 30-10 — visitas, briefings e apresentações, cada um com status';
create index compromissos_negocio on public.compromissos (negocio_id, created_at);
create index compromissos_inicio on public.compromissos (inicio) where status in ('agendado', 'confirmado', 'remarcado');
create trigger compromissos_updated_at before update on public.compromissos
  for each row execute function public.atualizar_updated_at();

-- Cada mudança de agendamento entra no histórico do negócio.
create or replace function public.registrar_compromisso() returns trigger
language plpgsql security definer set search_path = public as $$
declare rotulo text := case new.tipo when 'visita' then 'Visita' when 'briefing' then 'Briefing' else 'Apresentação' end;
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status and new.inicio is not distinct from old.inicio then
    return new;
  end if;
  insert into public.atividades (negocio_id, tipo, texto) values (new.negocio_id,
    case when new.tipo = 'visita' then 'visita'::public.tipo_atividade else 'reuniao' end,
    format('%s: %s%s', rotulo, replace(new.status::text, '_', ' '),
      case when new.inicio is null then '' else ' em ' || to_char(new.inicio, 'DD/MM HH24:MI') end));
  return new;
end;
$$;
create trigger compromissos_historico after insert or update on public.compromissos
  for each row execute function public.registrar_compromisso();

alter table public.compromissos enable row level security;
create policy compromissos_le on public.compromissos for select to authenticated using (public.ve_negocio_id(negocio_id));
create policy compromissos_cria on public.compromissos for insert to authenticated
  with check (public.ve_negocio_id(negocio_id) and criado_por = auth.uid());
create policy compromissos_altera on public.compromissos for update to authenticated
  using (public.ve_negocio_id(negocio_id)) with check (public.ve_negocio_id(negocio_id));

-- ---------------------------------------------------------------- quem cuida de cada etapa
alter table public.configuracao add column responsaveis jsonb not null default jsonb_build_object(
  'lead', 'vendedor', 'visita', 'vendedor', 'briefing', 'projetista', 'projeto', 'projetista', 'apresentacao', 'vendedor',
  'ajustes', 'projetista', 'negociacao', 'vendedor', 'contrato', 'vendedor', 'nutricao', 'vendedor'
) check (jsonb_typeof(responsaveis) = 'object');

-- ---------------------------------------------------------------- proteção: a etapa contrato só pela função
create or replace function public.proteger_etapa_contrato() returns trigger
language plpgsql as $$
begin
  if coalesce(current_setting('ftt.operacao', true), '') = 'sim' then
    return new;
  end if;
  if new.etapa = 'contrato' and (tg_op = 'INSERT' or old.etapa is distinct from 'contrato') then
    raise exception 'O negócio só vai para Contrato pela função emitir_contrato.' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and new.assinado_em is distinct from old.assinado_em and old.contrato_numero is null then
    raise exception 'Só é possível marcar assinatura depois do contrato emitido.' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger negocios_etapa_contrato before insert or update on public.negocios
  for each row execute function public.proteger_etapa_contrato();

-- emitir_contrato passa a levar o negócio para a etapa Contrato.
create or replace function public.emitir_contrato(p_negocio uuid) returns text
language plpgsql security definer set search_path = public as $$
declare n public.negocios; c public.clientes; numero text; prox integer; liberado boolean;
begin
  select * into n from public.negocios where id = p_negocio for update;
  if n.id is null or not public.ve_negocio(n) then raise exception 'Negócio não encontrado.' using errcode = 'P0002'; end if;
  if n.contrato_numero is not null then return n.contrato_numero; end if;
  if not exists (select 1 from public.ambientes where negocio_id = p_negocio and ativo) then raise exception 'O negócio não tem ambientes.'; end if;
  liberado := public.papel_aprova('vendedor', n.desconto_pct)
    or public.papel_aprova(public.papel_atual(), n.desconto_pct)
    or (n.aprovacao_situacao = 'aprovada' and n.aprovacao_desconto_pct >= n.desconto_pct);
  if not liberado then raise exception 'O desconto ainda não foi aprovado.' using errcode = '42501'; end if;
  select * into c from public.clientes where id = n.cliente_id;
  if c.documento = '' or c.endereco = '' or c.endereco_obra = '' or c.email = '' then
    raise exception 'Cadastro do cliente incompleto para o contrato.';
  end if;
  update public.configuracao set proximo_contrato = proximo_contrato + 1 where id = 1 returning proximo_contrato - 1 into prox;
  numero := lpad(prox::text, 5, '0') || '/' || extract(year from now())::text;
  perform set_config('ftt.operacao', 'sim', true);
  update public.negocios set contrato_numero = numero, contrato_emitido_em = now(), contrato_emitido_por = public.nome_atual(),
    etapa = 'contrato', status = null
  where id = p_negocio;
  perform set_config('ftt.operacao', '', true);
  insert into public.atividades (negocio_id, tipo, texto) values (p_negocio, 'sistema', format('Contrato %s emitido.', numero));
  insert into public.auditoria (acao, detalhe) values ('Contrato emitido', format('Contrato %s — %s', numero, n.titulo));
  return numero;
end;
$$;
