-- DMC:    FTT-10-20-00-610A
-- Título: Identidade e acesso › Permissões › Perfil "Gerente de projetos" (novo valor do papel)
-- BREX:   FTT-00-00-00-022A
--
-- Fica sozinho neste arquivo: o Postgres só deixa usar um valor novo de enum depois que ele foi gravado.
alter type public.papel add value if not exists 'gerente_projetos' after 'projetista';
