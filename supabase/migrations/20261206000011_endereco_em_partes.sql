-- DMC:    FTT-30-40-50-600A
-- Título: Comercial › Clientes › Endereço em partes (CEP, rua, número, complemento, bairro, cidade, UF)
-- BREX:   FTT-00-00-00-022A
--
-- Pedido do usuário de teste: logradouro, bairro, CEP e cidade separados. O texto completo
-- (endereco, endereco_obra) continua sendo o que o contrato, o orçamento e o app antigo usam;
-- as partes ficam ao lado, num jsonb, e o app novo monta o texto a partir delas. Só acrescenta:
-- nada que existe muda e o app antigo, que não lê as colunas novas, continua funcionando.
-- Mesmas políticas de clientes (clientes_cria, clientes_altera).

alter table public.clientes
  add column if not exists endereco_partes jsonb,
  add column if not exists endereco_obra_partes jsonb;

alter table public.clientes drop constraint if exists clientes_endereco_partes_ok;
alter table public.clientes add constraint clientes_endereco_partes_ok check (
  (endereco_partes is null or (jsonb_typeof(endereco_partes) = 'object' and pg_column_size(endereco_partes) <= 2000))
  and (endereco_obra_partes is null or (jsonb_typeof(endereco_obra_partes) = 'object' and pg_column_size(endereco_obra_partes) <= 2000))
);

comment on column public.clientes.endereco_partes is 'Endereço residencial/sede em partes {cep, logradouro, numero, complemento, bairro, cidade, uf}; o texto em endereco é montado a partir delas.';
comment on column public.clientes.endereco_obra_partes is 'Endereço da obra em partes; o texto em endereco_obra é montado a partir delas.';
