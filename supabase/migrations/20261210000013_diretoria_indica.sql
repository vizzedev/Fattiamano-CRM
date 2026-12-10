-- DMC:    FTT-30-50-00-610A
-- Título: Comercial › Cadastros › Diretoria como opção de "Quem indicou"
-- BREX:   FTT-00-00-00-022A
--
-- Pedido do usuário (10/12): no novo lead, "Quem indicou" ganha a opção Diretoria.
-- A lista vem dos indicadores cadastrados, então basta um cadastro de indicador chamado
-- "Diretoria", sem comissão (0%). Só dado: nenhum tipo do banco muda, pode rodar antes
-- ou depois do deploy. Idempotente.

insert into public.profissionais (tipo, nome, escritorio, percentual_padrao, ativo)
values ('indicador', 'Diretoria', 'Fattiamano', 0, true)
on conflict (tipo, nome) do update set ativo = true;
