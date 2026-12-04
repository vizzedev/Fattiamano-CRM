-- DMC:    FTT-30-10-00-600A
-- Título: Comercial › Funil › Ordem manual dos cards dentro da coluna
-- BREX:   FTT-00-00-00-022A
--
-- Cada negócio ganha uma posição. No funil e nos workspaces, os cards de uma coluna seguem a
-- posição (menor em cima); quem ainda não tem posição fica depois, na ordem de hoje (mais novos
-- primeiro). Ao soltar um card entre dois outros, o app grava um número entre os dois, então
-- normalmente só o card arrastado muda. Só acrescenta: nada que existe muda, e o app antigo
-- (que não lê a coluna) continua funcionando. Quem pode mudar a posição é quem já pode alterar o
-- negócio pelo funil (mesma política negocios_altera e mesmas travas da fila).

alter table public.negocios add column if not exists posicao double precision;

comment on column public.negocios.posicao is 'Ordem manual do card na coluna do funil (menor em cima); nula = sem ordem manual.';
