-- DMC:    FTT-30-00-00-710A
-- Título: Comercial › Banco › Testes do funil de 9 etapas, dos agendamentos e do bloqueio
-- Roda depois de 10_rls_comercial.sql e usa os negócios criados lá. Cada bloco falha (raise) se a regra não for cumprida.
\set ON_ERROR_STOP on
create function pg_temp.como(p uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', p::text, false);
$$;
set role authenticated;

-- Ana: o contrato emitido levou o negócio para a etapa Contrato
select pg_temp.como('00000000-0000-4000-8000-000000000003');
do $$ begin
  if (select etapa from public.negocios where id = '00000000-0000-4000-8000-0000000000d1') <> 'contrato' then
    raise exception 'FALHA: emitir_contrato não levou à etapa Contrato'; end if;
end $$;

-- Ana não leva um negócio para Contrato sem emitir
do $$ begin
  begin
    update public.negocios set etapa = 'contrato' where id = '00000000-0000-4000-8000-0000000000d2';
    raise exception 'FALHA: etapa Contrato sem emitir';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Trocar de etapa renova a data de entrada
update public.negocios set etapa_desde = now() - interval '10 days' where id = '00000000-0000-4000-8000-0000000000d2';
update public.negocios set etapa = 'negociacao', status = null where id = '00000000-0000-4000-8000-0000000000d2';
do $$ begin
  if (select etapa_desde from public.negocios where id = '00000000-0000-4000-8000-0000000000d2') < now() - interval '1 minute' then
    raise exception 'FALHA: etapa_desde não foi renovada'; end if;
end $$;

-- Status manual fora da lista é recusado
do $$ begin
  begin
    update public.negocios set status = 'inventado' where id = '00000000-0000-4000-8000-0000000000d2';
    raise exception 'FALHA: status inválido aceito';
  exception when check_violation then null;
  end;
end $$;

-- Móveis soltos não entram em Briefing
insert into public.negocios (id, cliente_id, titulo, tipo, vendedora_id, captacao_id, pagamento)
  values ('00000000-0000-4000-8000-0000000000d3', '00000000-0000-4000-8000-0000000000b1', 'Poltronas', 'soltos',
          '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a1', '{}');
do $$ begin
  begin
    update public.negocios set etapa = 'briefing' where id = '00000000-0000-4000-8000-0000000000d3';
    raise exception 'FALHA: soltos em briefing';
  exception when check_violation then null;
  end;
end $$;

-- Agendamento: sem data só pode ficar "a agendar"
do $$ begin
  begin
    insert into public.compromissos (negocio_id, tipo, status) values ('00000000-0000-4000-8000-0000000000d2', 'visita', 'agendado');
    raise exception 'FALHA: agendado sem data';
  exception when check_violation then null;
  end;
end $$;

-- Ana agenda uma apresentação e a mudança entra no histórico
insert into public.compromissos (id, negocio_id, tipo, status, inicio, local, responsavel)
  values ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000d2', 'apresentacao', 'agendado',
          '2026-12-10 14:00', 'Loja', 'Ana');
update public.compromissos set status = 'confirmado' where id = '00000000-0000-4000-8000-0000000000e1';
do $$ begin
  if (select count(*) from public.atividades where negocio_id = '00000000-0000-4000-8000-0000000000d2' and texto like 'Apresentação:%') <> 2 then
    raise exception 'FALHA: histórico do agendamento'; end if;
end $$;

-- Assinatura só depois do contrato
do $$ begin
  begin
    update public.negocios set assinado_em = current_date where id = '00000000-0000-4000-8000-0000000000d2';
    raise exception 'FALHA: assinatura sem contrato';
  exception when insufficient_privilege then null;
  end;
end $$;
update public.negocios set assinado_em = current_date where id = '00000000-0000-4000-8000-0000000000d1';

-- Bloqueio do card: só os motivos da lista
update public.negocios set bloqueio_motivo = 'Aguardando cliente', bloqueio_previsao = current_date + 3,
  bloqueio_proxima_acao = 'Ligar para confirmar medidas' where id = '00000000-0000-4000-8000-0000000000d2';
do $$ begin
  begin
    update public.negocios set bloqueio_motivo = 'Qualquer coisa' where id = '00000000-0000-4000-8000-0000000000d2';
    raise exception 'FALHA: motivo de bloqueio inválido';
  exception when check_violation then null;
  end;
end $$;

-- Bia (outra vendedora) e o montador não veem os agendamentos da Ana
select pg_temp.como('00000000-0000-4000-8000-000000000004');
do $$ begin
  if (select count(*) from public.compromissos) <> 0 then raise exception 'FALHA: Bia viu agendamento da Ana'; end if;
  begin
    insert into public.compromissos (negocio_id, tipo) values ('00000000-0000-4000-8000-0000000000d2', 'visita');
    raise exception 'FALHA: Bia agendou no negócio da Ana';
  exception when insufficient_privilege then null;
  end;
end $$;
select pg_temp.como('00000000-0000-4000-8000-000000000005');
do $$ begin
  if (select count(*) from public.compromissos) <> 0 then raise exception 'FALHA: montador viu agendamentos'; end if;
end $$;

-- Gerente vê o agendamento e a configuração de responsáveis
select pg_temp.como('00000000-0000-4000-8000-000000000002');
do $$ begin
  if (select count(*) from public.compromissos) <> 1 then raise exception 'FALHA: gerente não vê agendamento'; end if;
  if (select responsaveis ->> 'briefing' from public.configuracao) <> 'projetista' then raise exception 'FALHA: responsáveis padrão'; end if;
end $$;
reset role;
select 'TESTES DO FUNIL PASSARAM' as resultado;
