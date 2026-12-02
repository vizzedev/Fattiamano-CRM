/**
 * DMC:    FTT-10-10-00-100A
 * Título: Identidade e acesso › Sessão › Tipos e schemas
 * BREX:   FTT-00-00-00-022A
 */
import { z } from 'zod';

export const PAPEIS = [
  'diretoria',
  'gerente_comercial',
  'vendedor',
  'projetista',
  'supervisao_tecnica',
  'financeiro',
  'coordenacao_pos_venda',
  'montador',
] as const;

export const papelSchema = z.enum(PAPEIS);
export type Papel = z.infer<typeof papelSchema>;

export const ROTULO_PAPEL: Readonly<Record<Papel, string>> = {
  diretoria: 'Diretoria',
  gerente_comercial: 'Gerente comercial',
  vendedor: 'Vendedor(a)',
  projetista: 'Projetista',
  supervisao_tecnica: 'Supervisão técnica',
  financeiro: 'Financeiro',
  coordenacao_pos_venda: 'Coordenação de pós-venda',
  montador: 'Montador',
};

export const perfilSchema = z.object({
  id: z.uuid(),
  nome: z.string().min(1),
  papel: papelSchema,
  ativo: z.boolean(),
});
export type Perfil = Readonly<z.infer<typeof perfilSchema>>;

export const loginSchema = z.object({
  email: z.email('Digite um e-mail válido.'),
  senha: z.string().min(8, 'A senha tem no mínimo 8 caracteres.'),
});
export type DadosLogin = z.infer<typeof loginSchema>;

export const AREAS = ['comercial', 'pos_venda', 'financeiro', 'administracao'] as const;
export type Area = (typeof AREAS)[number];
