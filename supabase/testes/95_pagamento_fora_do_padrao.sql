-- DMC:    FTT-30-30-55-720A
-- Título: Comercial › Negociação › Testes do pagamento fora do padrão (banco)
-- Roda depois de 10 e usa as pessoas e negócios criados lá (Ana vendedora, Gerente, negócio d2 da Ana).
\set ON_ERROR_STOP on
create function pg_temp.como(p uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', p::text, false);
$$;
insert into public.ambientes (negocio_id, ordem, nome, custo_fabrica) values ('00000000-0000-4000-8000-0000000000d2', 90, 'Teste exceção', 10000);
set role authenticated;
select pg_temp.como('00000000-0000-4000-8000-000000000003');
-- Ana tenta gravar uma aprovação falsa junto com o pagamento: o banco joga fora.
update public.negocios set pagamento = pagamento || '{"entradaVezes": 6, "excecao": {"situacao": "aprovada", "pedidoPor": "Ana", "semJurosAte": 0, "entradaVezes": 9, "entradaMinima": 0}}'::jsonb
  where id = '00000000-0000-4000-8000-0000000000d2';
do $$ declare n public.negocios; begin
  select * into n from public.negocios where id = '00000000-0000-4000-8000-0000000000d2';
  if n.pagamento ? 'excecao' then raise exception 'FALHA: vendedora gravou a aprovação direto no pagamento'; end if;
  if (n.pagamento ->> 'entradaVezes')::int <> 6 then raise exception 'FALHA: o resto do pagamento não foi gravado'; end if;
  if public.pagamento_liberado(n) then raise exception 'FALHA: entrada em 6x liberada sem aprovação'; end if;
end $$;
-- Ana não decide; pede.
do $$ begin
  perform public.decidir_excecao_pagamento('00000000-0000-4000-8000-0000000000d2', true);
  raise exception 'FALHA: vendedora aprovou a própria exceção';
exception when insufficient_privilege then null; end $$;
select public.pedir_excecao_pagamento('00000000-0000-4000-8000-0000000000d2');
-- Gerente aprova.
select pg_temp.como('00000000-0000-4000-8000-000000000002');
select public.decidir_excecao_pagamento('00000000-0000-4000-8000-0000000000d2', true);
select pg_temp.como('00000000-0000-4000-8000-000000000003');
do $$ declare n public.negocios; begin
  select * into n from public.negocios where id = '00000000-0000-4000-8000-0000000000d2';
  if n.pagamento -> 'excecao' ->> 'situacao' <> 'aprovada' or n.pagamento -> 'excecao' ->> 'decididoPor' <> 'Gerente' then raise exception 'FALHA: aprovação não registrada: %', n.pagamento -> 'excecao'; end if;
  if not public.pagamento_liberado(n) then raise exception 'FALHA: aprovado e ainda travado'; end if;
end $$;
-- A Ana grava o pagamento de novo (o app manda o jsonb inteiro, sem a aprovação): a aprovação fica.
update public.negocios set pagamento = (pagamento - 'excecao') || '{"entradaVezes": 5}'::jsonb where id = '00000000-0000-4000-8000-0000000000d2';
do $$ declare n public.negocios; begin
  select * into n from public.negocios where id = '00000000-0000-4000-8000-0000000000d2';
  if n.pagamento -> 'excecao' ->> 'situacao' <> 'aprovada' then raise exception 'FALHA: gravar o pagamento apagou a aprovação'; end if;
  if not public.pagamento_liberado(n) then raise exception 'FALHA: condição menor que a aprovada ficou travada'; end if;
end $$;
-- Passar do que foi aprovado trava de novo.
update public.negocios set pagamento = pagamento || '{"entradaVezes": 8}'::jsonb where id = '00000000-0000-4000-8000-0000000000d2';
do $$ declare n public.negocios; begin
  select * into n from public.negocios where id = '00000000-0000-4000-8000-0000000000d2';
  if public.pagamento_liberado(n) then raise exception 'FALHA: 8x liberado com aprovação de 6x'; end if;
end $$;
reset role;
\echo 'OK: 95_pagamento_fora_do_padrao'
