-- DMC:    FTT-30-50-00-600A
-- Título: Comercial › Cadastros › Gerentes na equipe (gerente comercial e gerente de projetos)
-- BREX:   FTT-00-00-00-022A
--
-- A tela "Especificadores e equipe" ganha a categoria Gerentes. Cada gerente tem um cadastro
-- ligado ao login, como vendedores e projetistas. A gerente de projetos continua também
-- no cadastro de projetistas, para poder ficar com projetos.
-- Rodar sem transação única (psql sem -1): o valor novo do tipo só vale depois de gravado.

alter type public.tipo_profissional add value if not exists 'gerente_comercial';
alter type public.tipo_profissional add value if not exists 'gerente_projetos';

-- Quem já tem login de gerente ganha o cadastro agora.
insert into public.profissionais (tipo, nome, email, telefone, perfil_id)
select (case p.papel when 'gerente_comercial' then 'gerente_comercial' else 'gerente_projetos' end)::public.tipo_profissional,
       p.nome, coalesce(p.email, ''), coalesce(p.telefone, ''), p.id
from public.perfis p
where p.papel in ('gerente_comercial', 'supervisao_tecnica') and p.ativo
  and not exists (
    select 1 from public.profissionais x
    where x.perfil_id = p.id
      and x.tipo = (case p.papel when 'gerente_comercial' then 'gerente_comercial' else 'gerente_projetos' end)::public.tipo_profissional
  );
