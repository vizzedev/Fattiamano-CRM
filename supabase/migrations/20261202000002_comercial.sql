-- DMC:    FTT-30-00-00-600A
-- Título: Comercial › Banco › Tabelas, permissões (RLS) e operações do comercial
-- BREX:   FTT-00-00-00-022A
--
-- Quem vê o quê:
--   diretoria, gerente comercial, projetista e supervisão técnica: todos os negócios.
--   vendedor: os negócios em que é a vendedora (ou que cadastrou) e os clientes desses negócios.
-- Operações sensíveis (aprovar desconto, emitir contrato, importar ambientes) só por funções do banco,
-- que conferem o papel de quem chama.

-- ---------------------------------------------------------------- tipos
create type public.tipo_negocio as enum ('planejados', 'soltos');
create type public.etapa_negocio as enum (
  'contato', 'projeto', 'apresentacao', 'devolutiva', 'alteracao', 'reapresentacao', 'congelado', 'fechamento',
  'envio_proposta', 'retorno'
);
create type public.situacao_negocio as enum ('aberto', 'ganho', 'perdido');
create type public.origem_cliente as enum ('instagram', 'whatsapp', 'indicacao', 'arquiteto', 'loja', 'site');
create type public.tipo_pessoa as enum ('pf', 'pj');
create type public.tipo_profissional as enum ('arquiteto', 'indicador', 'projetista', 'vendedora');
create type public.tipo_captacao as enum ('vendedora', 'arquiteto', 'indicador');
create type public.tipo_atividade as enum ('contato', 'visita', 'reuniao', 'projeto', 'sistema');
create type public.situacao_aprovacao as enum ('pendente', 'aprovada', 'recusada');

-- ---------------------------------------------------------------- papéis
create or replace function public.papel_comercial() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.papel_atual() in ('diretoria', 'gerente_comercial', 'vendedor', 'projetista', 'supervisao_tecnica'), false)
$$;

create or replace function public.ve_todo_comercial() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.papel_atual() in ('diretoria', 'gerente_comercial', 'projetista', 'supervisao_tecnica'), false)
$$;

create or replace function public.gestao_comercial() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.papel_atual() in ('diretoria', 'gerente_comercial'), false)
$$;

create or replace function public.nome_atual() returns text
language sql stable security definer set search_path = public as $$
  select nome from public.perfis where id = auth.uid()
$$;

-- ---------------------------------------------------------------- configuração
create table public.contas_bancarias (
  id uuid primary key default gen_random_uuid(),
  apelido text not null check (char_length(apelido) between 1 and 60),
  banco text not null check (char_length(banco) between 1 and 120),
  agencia text not null default '' check (char_length(agencia) <= 20),
  conta text not null check (char_length(conta) between 1 and 30),
  titular text not null default '' check (char_length(titular) <= 160),
  documento text not null default '' check (char_length(documento) <= 20),
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);
comment on table public.contas_bancarias is 'SNS 30-70 — contas que aparecem no contrato';

create table public.configuracao (
  id smallint primary key default 1 check (id = 1),
  empresa jsonb not null,
  parametros jsonb not null,
  prazos jsonb not null,
  conta_fabrica_id uuid references public.contas_bancarias (id),
  proximo_contrato integer not null default 1 check (proximo_contrato > 0),
  updated_at timestamptz not null default now()
);
comment on table public.configuracao is 'SNS 30-70 — parâmetros da loja (linha única)';
create trigger configuracao_updated_at before update on public.configuracao
  for each row execute function public.atualizar_updated_at();

-- ---------------------------------------------------------------- cadastros
create table public.profissionais (
  id uuid primary key default gen_random_uuid(),
  tipo public.tipo_profissional not null,
  nome text not null check (char_length(nome) between 2 and 120),
  escritorio text not null default '' check (char_length(escritorio) <= 160),
  telefone text not null default '' check (char_length(telefone) <= 30),
  email text not null default '' check (char_length(email) <= 160),
  documento text not null default '' check (char_length(documento) <= 20),
  chave_pix text not null default '' check (char_length(chave_pix) <= 120),
  percentual_padrao numeric(5, 2) check (percentual_padrao between 0 and 30),
  perfil_id uuid references public.perfis (id) on delete set null,
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tipo, nome)
);
comment on table public.profissionais is 'SNS 30-50 — arquitetos, indicadores, projetistas e vendedoras';
create trigger profissionais_updated_at before update on public.profissionais
  for each row execute function public.atualizar_updated_at();

create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  tipo_pessoa public.tipo_pessoa not null default 'pf',
  nome text not null check (char_length(nome) between 2 and 160),
  telefone text not null check (char_length(telefone) between 8 and 30),
  email text not null default '' check (char_length(email) <= 160),
  documento text not null default '' check (char_length(documento) <= 20),
  endereco text not null default '' check (char_length(endereco) <= 300),
  endereco_obra text not null default '' check (char_length(endereco_obra) <= 300),
  origem public.origem_cliente not null default 'loja',
  criado_por uuid not null default auth.uid() references public.perfis (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.clientes is 'SNS 30-40 — clientes (um cliente pode ter negócios de planejados e de soltos)';
create trigger clientes_updated_at before update on public.clientes
  for each row execute function public.atualizar_updated_at();

-- ---------------------------------------------------------------- negócios
create table public.negocios (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes (id) on delete restrict,
  titulo text not null check (char_length(titulo) between 1 and 160),
  tipo public.tipo_negocio not null,
  etapa public.etapa_negocio not null default 'contato',
  situacao public.situacao_negocio not null default 'aberto',
  vendedora_id uuid not null references public.profissionais (id),
  projetista_id uuid references public.profissionais (id),
  captacao_tipo public.tipo_captacao not null default 'vendedora',
  captacao_id uuid not null references public.profissionais (id),
  arquiteto_id uuid references public.profissionais (id),
  rt_pct numeric(5, 2) not null default 10 check (rt_pct between 0 and 30),
  proximo_contato date not null default current_date,
  ultimo_contato date not null default current_date,
  versao_projeto integer not null default 0 check (versao_projeto >= 0),
  desconto_pct numeric(5, 2) not null default 0 check (desconto_pct between 0 and 100),
  pagamento jsonb not null,
  aprovacao_desconto_pct numeric(5, 2),
  aprovacao_situacao public.situacao_aprovacao,
  aprovacao_pedido_por text,
  aprovacao_decidido_por text,
  aprovacao_motivo text,
  motivo_perda text,
  retomar_em date,
  contrato_numero text unique,
  contrato_emitido_em timestamptz,
  contrato_emitido_por text,
  criado_por uuid not null default auth.uid() references public.perfis (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.negocios is 'SNS 30-10 — negócio de planejados ou de soltos, cada um com seu funil e contrato';
create index negocios_cliente on public.negocios (cliente_id);
create index negocios_vendedora on public.negocios (vendedora_id);
create trigger negocios_updated_at before update on public.negocios
  for each row execute function public.atualizar_updated_at();

create table public.ambientes (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  ordem integer not null check (ordem >= 0),
  nome text not null check (char_length(nome) between 1 and 160),
  custo_fabrica numeric(12, 2) not null check (custo_fabrica >= 0),
  cor text not null default '',
  puxador text not null default '',
  ferragem text not null default '',
  observacao text not null default '',
  ativo boolean not null default true
);
comment on table public.ambientes is 'SNS 30-30 — ambientes importados do PROMOB (versão atual do projeto)';
create index ambientes_negocio on public.ambientes (negocio_id, ordem);

create table public.atividades (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  data timestamptz not null default now(),
  tipo public.tipo_atividade not null,
  texto text not null check (char_length(texto) between 1 and 2000),
  autor_id uuid default auth.uid() references public.perfis (id),
  autor_nome text not null default coalesce(public.nome_atual(), 'Sistema')
);
comment on table public.atividades is 'SNS 30-20 — histórico do negócio';
create index atividades_negocio on public.atividades (negocio_id, data desc);

create table public.auditoria (
  id bigint generated always as identity primary key,
  data timestamptz not null default now(),
  usuario_id uuid default auth.uid(),
  usuario_nome text not null default coalesce(public.nome_atual(), 'Sistema'),
  acao text not null check (char_length(acao) between 1 and 80),
  detalhe text not null default '' check (char_length(detalhe) <= 1000)
);
comment on table public.auditoria is 'SNS 30-70 — trilha de auditoria (só inclusão)';
create index auditoria_data on public.auditoria (data desc);

-- ---------------------------------------------------------------- visibilidade do vendedor
create or replace function public.vendedora_atual() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.profissionais where perfil_id = auth.uid() and tipo = 'vendedora' limit 1
$$;

create or replace function public.ve_negocio(n public.negocios) returns boolean
language sql stable security definer set search_path = public as $$
  select public.ve_todo_comercial()
      or (public.papel_atual() = 'vendedor' and (n.vendedora_id = public.vendedora_atual() or n.criado_por = auth.uid()))
$$;

create or replace function public.ve_negocio_id(p_negocio uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.negocios n where n.id = p_negocio and public.ve_negocio(n))
$$;

create or replace function public.ve_cliente(p_cliente uuid, p_criado_por uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.ve_todo_comercial()
      or (public.papel_atual() = 'vendedor' and (
            p_criado_por = auth.uid()
            or exists (select 1 from public.negocios n where n.cliente_id = p_cliente and n.vendedora_id = public.vendedora_atual())))
$$;

-- ---------------------------------------------------------------- proteção de campos sensíveis
-- Aprovação e contrato só mudam por dentro das funções abaixo (que marcam ftt.operacao).
create or replace function public.proteger_negocio() returns trigger
language plpgsql as $$
begin
  if coalesce(current_setting('ftt.operacao', true), '') = 'sim' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.aprovacao_situacao is not null or new.contrato_numero is not null then
      raise exception 'Aprovação e contrato não podem ser definidos na criação.' using errcode = '42501';
    end if;
    return new;
  end if;
  if new.contrato_numero is distinct from old.contrato_numero
     or new.contrato_emitido_em is distinct from old.contrato_emitido_em
     or new.contrato_emitido_por is distinct from old.contrato_emitido_por then
    raise exception 'O contrato só é emitido pela função emitir_contrato.' using errcode = '42501';
  end if;
  if new.aprovacao_situacao in ('aprovada', 'recusada')
     and (new.aprovacao_situacao is distinct from old.aprovacao_situacao
          or new.aprovacao_desconto_pct is distinct from old.aprovacao_desconto_pct) then
    raise exception 'A decisão do desconto só é registrada pela função decidir_aprovacao.' using errcode = '42501';
  end if;
  -- Subir o desconto acima do aprovado derruba a aprovação.
  if new.aprovacao_situacao is not null and new.desconto_pct > coalesce(new.aprovacao_desconto_pct, 0) then
    new.aprovacao_situacao := null;
    new.aprovacao_desconto_pct := null;
    new.aprovacao_decidido_por := null;
    new.aprovacao_motivo := null;
  end if;
  -- Depois do contrato emitido, valores e pagamento ficam travados.
  if old.contrato_numero is not null and (new.desconto_pct is distinct from old.desconto_pct or new.pagamento is distinct from old.pagamento) then
    raise exception 'Contrato já emitido: desconto e pagamento não podem mudar.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger negocios_proteger before insert or update on public.negocios
  for each row execute function public.proteger_negocio();

-- ---------------------------------------------------------------- RLS
alter table public.contas_bancarias enable row level security;
alter table public.configuracao enable row level security;
alter table public.profissionais enable row level security;
alter table public.clientes enable row level security;
alter table public.negocios enable row level security;
alter table public.ambientes enable row level security;
alter table public.atividades enable row level security;
alter table public.auditoria enable row level security;

create policy contas_le on public.contas_bancarias for select to authenticated using (public.papel_comercial());
create policy contas_diretoria on public.contas_bancarias for all to authenticated
  using (public.papel_atual() = 'diretoria') with check (public.papel_atual() = 'diretoria');

create policy config_le on public.configuracao for select to authenticated using (public.papel_comercial());
create policy config_diretoria on public.configuracao for update to authenticated
  using (public.papel_atual() = 'diretoria') with check (public.papel_atual() = 'diretoria');

create policy profissionais_le on public.profissionais for select to authenticated using (public.papel_comercial());
create policy profissionais_grava on public.profissionais for insert to authenticated with check (public.papel_comercial());
create policy profissionais_altera on public.profissionais for update to authenticated
  using (public.gestao_comercial() or (public.papel_comercial() and tipo in ('arquiteto', 'indicador')))
  with check (public.gestao_comercial() or (public.papel_comercial() and tipo in ('arquiteto', 'indicador')));

create policy clientes_le on public.clientes for select to authenticated using (public.ve_cliente(id, criado_por));
create policy clientes_cria on public.clientes for insert to authenticated with check (public.papel_comercial() and criado_por = auth.uid());
create policy clientes_altera on public.clientes for update to authenticated
  using (public.ve_cliente(id, criado_por)) with check (public.papel_comercial());

create policy negocios_le on public.negocios for select to authenticated using (public.ve_negocio(negocios));
create policy negocios_cria on public.negocios for insert to authenticated
  with check (public.papel_comercial() and criado_por = auth.uid() and (public.ve_todo_comercial() or vendedora_id = public.vendedora_atual()));
create policy negocios_altera on public.negocios for update to authenticated
  using (public.ve_negocio(negocios)) with check (public.ve_negocio(negocios));

create policy ambientes_le on public.ambientes for select to authenticated using (public.ve_negocio_id(negocio_id));
create policy ambientes_altera on public.ambientes for update to authenticated
  using (public.ve_negocio_id(negocio_id)) with check (public.ve_negocio_id(negocio_id));

create policy atividades_le on public.atividades for select to authenticated using (public.ve_negocio_id(negocio_id));
create policy atividades_cria on public.atividades for insert to authenticated
  with check (public.ve_negocio_id(negocio_id) and autor_id = auth.uid());

create policy auditoria_le on public.auditoria for select to authenticated using (public.gestao_comercial());
create policy auditoria_cria on public.auditoria for insert to authenticated
  with check (public.papel_comercial() and usuario_id = auth.uid());

-- perfis: gestão comercial vê os nomes da equipe (para filtros e histórico)
create policy perfis_gestao_le on public.perfis for select to authenticated using (public.gestao_comercial());

-- ---------------------------------------------------------------- operações
-- Alçada conforme a configuração: vendedor até X%, gerente até Y%, acima diretoria.
create or replace function public.papel_aprova(p_papel public.papel, p_pct numeric) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when p_papel = 'diretoria' then true
    when p_papel = 'gerente_comercial' then p_pct <= coalesce((select (parametros ->> 'alcadaGerentePct')::numeric from public.configuracao), 15)
    when p_papel = 'vendedor' then p_pct <= coalesce((select (parametros ->> 'alcadaVendedorPct')::numeric from public.configuracao), 5)
    else false
  end
$$;

create or replace function public.pedir_aprovacao(p_negocio uuid) returns void
language plpgsql security definer set search_path = public as $$
declare n public.negocios;
begin
  select * into n from public.negocios where id = p_negocio for update;
  if n.id is null or not public.ve_negocio(n) then raise exception 'Negócio não encontrado.' using errcode = 'P0002'; end if;
  perform set_config('ftt.operacao', 'sim', true);
  update public.negocios set aprovacao_desconto_pct = n.desconto_pct, aprovacao_situacao = 'pendente',
    aprovacao_pedido_por = public.nome_atual(), aprovacao_decidido_por = null, aprovacao_motivo = null
  where id = p_negocio;
  insert into public.atividades (negocio_id, tipo, texto) values (p_negocio, 'sistema', format('Pedido de aprovação de %s%% de desconto.', n.desconto_pct));
  insert into public.auditoria (acao, detalhe) values ('Pedido de aprovação', format('%s: %s%%', n.titulo, n.desconto_pct));
  perform set_config('ftt.operacao', '', true);
end;
$$;

create or replace function public.decidir_aprovacao(p_negocio uuid, p_aprovar boolean, p_motivo text default '') returns void
language plpgsql security definer set search_path = public as $$
declare n public.negocios;
begin
  select * into n from public.negocios where id = p_negocio for update;
  if n.id is null or n.aprovacao_situacao is distinct from 'pendente' then raise exception 'Não há pedido pendente.' using errcode = 'P0002'; end if;
  if not public.papel_aprova(public.papel_atual(), n.aprovacao_desconto_pct) then
    raise exception 'Este desconto está acima da sua alçada.' using errcode = '42501';
  end if;
  if not p_aprovar and char_length(trim(coalesce(p_motivo, ''))) = 0 then raise exception 'Informe o motivo da recusa.'; end if;
  perform set_config('ftt.operacao', 'sim', true);
  update public.negocios set aprovacao_situacao = case when p_aprovar then 'aprovada'::public.situacao_aprovacao else 'recusada' end,
    aprovacao_decidido_por = public.nome_atual(), aprovacao_motivo = nullif(trim(p_motivo), '')
  where id = p_negocio;
  insert into public.atividades (negocio_id, tipo, texto) values (p_negocio, 'sistema',
    case when p_aprovar then format('Desconto de %s%% aprovado.', n.aprovacao_desconto_pct) else format('Desconto recusado: %s', p_motivo) end);
  insert into public.auditoria (acao, detalhe) values (case when p_aprovar then 'Desconto aprovado' else 'Desconto recusado' end,
    format('%s: %s%%%s', n.titulo, n.aprovacao_desconto_pct, case when p_aprovar then '' else ' — ' || p_motivo end));
  perform set_config('ftt.operacao', '', true);
end;
$$;

-- Troca os ambientes pela nova versão importada do PROMOB.
create or replace function public.importar_ambientes(p_negocio uuid, p_ambientes jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare n public.negocios; qtd integer;
begin
  select * into n from public.negocios where id = p_negocio for update;
  if n.id is null or not public.ve_negocio(n) then raise exception 'Negócio não encontrado.' using errcode = 'P0002'; end if;
  if n.contrato_numero is not null then raise exception 'Contrato já emitido: o projeto não pode ser trocado.' using errcode = '42501'; end if;
  if jsonb_typeof(p_ambientes) <> 'array' or jsonb_array_length(p_ambientes) > 60 then raise exception 'Lista de ambientes inválida.'; end if;
  delete from public.ambientes where negocio_id = p_negocio;
  insert into public.ambientes (negocio_id, ordem, nome, custo_fabrica, cor, puxador, ferragem, observacao, ativo)
  select p_negocio, (a ->> 'ordem')::integer, a ->> 'nome', (a ->> 'custoFabrica')::numeric,
         coalesce(a ->> 'cor', ''), coalesce(a ->> 'puxador', ''), coalesce(a ->> 'ferragem', ''), coalesce(a ->> 'observacao', ''), true
  from jsonb_array_elements(p_ambientes) a;
  get diagnostics qtd = row_count;
  perform set_config('ftt.operacao', 'sim', true);
  update public.negocios set versao_projeto = versao_projeto + 1, aprovacao_situacao = null, aprovacao_desconto_pct = null,
    aprovacao_decidido_por = null, aprovacao_motivo = null where id = p_negocio;
  perform set_config('ftt.operacao', '', true);
  insert into public.atividades (negocio_id, tipo, texto) values (p_negocio, 'projeto', format('Projeto R%s importado do PROMOB, %s ambientes.', n.versao_projeto + 1, qtd));
  insert into public.auditoria (acao, detalhe) values ('Importação PROMOB', format('%s: %s ambientes', n.titulo, qtd));
  return qtd;
end;
$$;

-- Emite o contrato com o próximo número (NNNNN/AAAA), conferindo desconto e cadastro.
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
  update public.negocios set contrato_numero = numero, contrato_emitido_em = now(), contrato_emitido_por = public.nome_atual()
  where id = p_negocio;
  perform set_config('ftt.operacao', '', true);
  insert into public.atividades (negocio_id, tipo, texto) values (p_negocio, 'sistema', format('Contrato %s emitido.', numero));
  insert into public.auditoria (acao, detalhe) values ('Contrato emitido', format('Contrato %s — %s', numero, n.titulo));
  return numero;
end;
$$;

revoke all on function public.pedir_aprovacao(uuid), public.decidir_aprovacao(uuid, boolean, text),
  public.importar_ambientes(uuid, jsonb), public.emitir_contrato(uuid) from public;
grant execute on function public.pedir_aprovacao(uuid), public.decidir_aprovacao(uuid, boolean, text),
  public.importar_ambientes(uuid, jsonb), public.emitir_contrato(uuid) to authenticated;

-- ---------------------------------------------------------------- dados iniciais
insert into public.configuracao (empresa, parametros, prazos, proximo_contrato) values (
  jsonb_build_object(
    'cabecalho', 'FATTIAMANO — BOA VISTA PLANEJADOS',
    'razaoSocial', 'BVB Indústria e Comércio de Móveis Ltda.',
    'cnpj', '43.915.700/0001-19',
    'endereco', 'Rua dos Jardins, n. 218 – sala 04, Bairro Residencial Damha II, CEP. 79.046-048, cidade de Campo Grande, MS',
    'enderecoLoja', 'Rua Dr. Paulo Machado, 200 - Royal Park, Campo Grande/MS',
    'cidade', 'Campo Grande/MS', 'fabrica', 'Boa Vista', 'origemFabrica', 'Nova Boa Vista/RS', 'foro', 'Campo Grande/MS'),
  jsonb_build_object(
    'markup', 2.75, 'parcelasSemJuros', 5, 'jurosMensalPct', 1, 'taxaCartaoPct', 1.5, 'fretePct', 13, 'montagemPct', 17,
    'impostoPct', 10, 'operacionalPct', 15, 'comissaoProjetistaPct', 2, 'comissaoGerentePct', 1, 'comissaoVendedoraPct', 2,
    'comissaoArquitetoPct', 10, 'alcadaVendedorPct', 5, 'alcadaGerentePct', 15),
  jsonb_build_object('entregaDias', 45, 'inicioMontagemDiasUteis', 7, 'conclusaoMontagemDias', 45, 'avariaDias', 40, 'validadeOrcamentoDias', 10),
  24
);
