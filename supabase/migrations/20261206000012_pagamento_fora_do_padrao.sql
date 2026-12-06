-- DMC:    FTT-30-30-55-600A
-- Título: Comercial › Negociação › Pagamento fora do padrão com aprovação da gerência ou da diretoria
-- BREX:   FTT-00-00-00-022A
--
-- Pedido do usuário de teste, regras escolhidas pelo usuário em 06/12: o vendedor pode montar
-- (1) saldo no Pix sem juros além do limite dos Parâmetros, (2) entrada em mais de 4 vezes e
-- (3) entrada abaixo do custo de fábrica; o contrato só sai com o ok da gerência comercial ou da
-- diretoria (ou se quem emite é uma delas). Tudo mora no jsonb negocios.pagamento:
--   semJurosForaDoPadrao (boolean) e excecao {situacao, pedidoPor, decididoPor, motivo,
--   semJurosAte, entradaVezes, entradaMinima} (a foto do que foi pedido/aprovado).
-- O app não escreve "excecao": o gatilho guarda sempre o valor que já estava; só as funções
-- pedir_excecao_pagamento e decidir_excecao_pagamento mudam. Nenhuma coluna nova.

-- O que o negócio pede agora: {semJurosAte, entradaVezes, entradaMinima, fora}.
create or replace function public.condicao_pagamento(n public.negocios) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  pg jsonb := coalesce(n.pagamento, '{}'::jsonb);
  limite integer;
  custo numeric;
  parcelas integer := coalesce((pg ->> 'parcelasSaldo')::integer, 1);
  vezes integer := coalesce((pg ->> 'entradaVezes')::integer, 1);
  entrada numeric;
  sem_juros boolean;
begin
  limite := coalesce((pg -> 'parametros' ->> 'parcelasSemJuros')::integer,
                     (select (parametros ->> 'parcelasSemJuros')::integer from public.configuracao where id = 1), 5);
  select coalesce(sum(custo_fabrica), 0) into custo from public.ambientes where negocio_id = n.id and ativo;
  entrada := coalesce((pg ->> 'entradaValor')::numeric, ceil(custo / 10) * 10);
  sem_juros := coalesce((pg ->> 'semJurosForaDoPadrao')::boolean, false) and coalesce(pg ->> 'modalidade', 'pix') = 'pix' and parcelas > limite;
  return jsonb_build_object(
    'semJurosAte', case when sem_juros then parcelas else 0 end,
    'entradaVezes', vezes,
    'entradaMinima', least(entrada, custo),
    'fora', sem_juros or vezes > 4 or entrada < custo);
end;
$$;

-- Liberado para o contrato: dentro do padrão, quem emite é da gestão, ou a aprovação cobre a condição.
create or replace function public.pagamento_liberado(n public.negocios) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare c jsonb := public.condicao_pagamento(n); ex jsonb := n.pagamento -> 'excecao';
begin
  if not (c ->> 'fora')::boolean or public.gestao_comercial() then return true; end if;
  return ex ->> 'situacao' = 'aprovada'
    and (c ->> 'semJurosAte')::integer <= coalesce((ex ->> 'semJurosAte')::integer, 0)
    and (c ->> 'entradaVezes')::integer <= greatest(coalesce((ex ->> 'entradaVezes')::integer, 4), 4)
    and (c ->> 'entradaMinima')::numeric >= coalesce((ex ->> 'entradaMinima')::numeric, 0) - 0.005;
end;
$$;

-- O app grava o pagamento inteiro; a parte "excecao" fica sempre como estava (só as funções mudam).
create or replace function public.proteger_excecao_pagamento() returns trigger
language plpgsql as $$
begin
  if coalesce(current_setting('ftt.operacao', true), '') = 'sim' then return new; end if;
  if tg_op = 'INSERT' or old.pagamento -> 'excecao' is null then
    new.pagamento := new.pagamento - 'excecao';
  else
    new.pagamento := jsonb_set(new.pagamento, '{excecao}', old.pagamento -> 'excecao');
  end if;
  return new;
end;
$$;

-- Nome começa com "a" para rodar antes das outras travas (gatilhos rodam em ordem alfabética).
drop trigger if exists negocios_a_excecao_pagamento on public.negocios;
create trigger negocios_a_excecao_pagamento before insert or update on public.negocios
  for each row execute function public.proteger_excecao_pagamento();

create or replace function public.pedir_excecao_pagamento(p_negocio uuid) returns void
language plpgsql security definer set search_path = public as $$
declare n public.negocios; c jsonb; texto text;
begin
  select * into n from public.negocios where id = p_negocio for update;
  if n.id is null or not public.ve_negocio(n) or not public.pode('mesa', true) then raise exception 'Negócio não encontrado.' using errcode = 'P0002'; end if;
  if n.contrato_numero is not null then raise exception 'Contrato já emitido: o pagamento não muda mais.' using errcode = '42501'; end if;
  c := public.condicao_pagamento(n);
  if not (c ->> 'fora')::boolean then raise exception 'O pagamento está dentro do padrão: não precisa de aprovação.'; end if;
  perform set_config('ftt.operacao', 'sim', true);
  update public.negocios set pagamento = jsonb_set(pagamento, '{excecao}', jsonb_strip_nulls(jsonb_build_object(
    'situacao', 'pendente', 'pedidoPor', coalesce(public.nome_atual(), ''),
    'semJurosAte', c -> 'semJurosAte', 'entradaVezes', c -> 'entradaVezes', 'entradaMinima', c -> 'entradaMinima')))
  where id = p_negocio;
  perform set_config('ftt.operacao', '', true);
  texto := 'Pagamento fora do padrão: pedido de aprovação.';
  insert into public.atividades (negocio_id, tipo, texto) values (p_negocio, 'sistema', texto);
  insert into public.auditoria (acao, detalhe) values ('Pedido de exceção no pagamento', n.titulo);
end;
$$;

create or replace function public.decidir_excecao_pagamento(p_negocio uuid, p_aprovar boolean, p_motivo text default '') returns void
language plpgsql security definer set search_path = public as $$
declare n public.negocios;
begin
  if not public.gestao_comercial() then raise exception 'Só a gerência comercial ou a diretoria decide o pagamento fora do padrão.' using errcode = '42501'; end if;
  if not p_aprovar and coalesce(trim(p_motivo), '') = '' then raise exception 'Escreva o motivo da recusa.'; end if;
  select * into n from public.negocios where id = p_negocio for update;
  if n.id is null or not public.ve_negocio(n) then raise exception 'Negócio não encontrado.' using errcode = 'P0002'; end if;
  if n.pagamento -> 'excecao' ->> 'situacao' is distinct from 'pendente' then raise exception 'Não há pedido esperando decisão.'; end if;
  perform set_config('ftt.operacao', 'sim', true);
  update public.negocios set pagamento = jsonb_set(pagamento, '{excecao}', (pagamento -> 'excecao') || jsonb_strip_nulls(jsonb_build_object(
    'situacao', case when p_aprovar then 'aprovada' else 'recusada' end, 'decididoPor', coalesce(public.nome_atual(), ''),
    'motivo', case when p_aprovar then null else left(trim(p_motivo), 300) end)))
  where id = p_negocio;
  perform set_config('ftt.operacao', '', true);
  insert into public.atividades (negocio_id, tipo, texto) values (p_negocio, 'sistema',
    case when p_aprovar then 'Pagamento fora do padrão: aprovado.' else format('Pagamento fora do padrão: recusado (%s).', left(trim(p_motivo), 300)) end);
  insert into public.auditoria (acao, detalhe) values (case when p_aprovar then 'Exceção no pagamento aprovada' else 'Exceção no pagamento recusada' end, n.titulo);
end;
$$;

-- Emissão do contrato: igual à da migração 20261202000003, mais a trava do pagamento fora do padrão.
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
  if not public.pagamento_liberado(n) then
    raise exception 'O pagamento está fora do padrão e ainda não foi aprovado pela gerência ou pela diretoria.' using errcode = '42501';
  end if;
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

revoke all on function public.condicao_pagamento(public.negocios), public.pagamento_liberado(public.negocios) from public;
revoke all on function public.pedir_excecao_pagamento(uuid), public.decidir_excecao_pagamento(uuid, boolean, text) from public;
grant execute on function public.pedir_excecao_pagamento(uuid), public.decidir_excecao_pagamento(uuid, boolean, text) to authenticated;
grant execute on function public.condicao_pagamento(public.negocios), public.pagamento_liberado(public.negocios) to authenticated;
