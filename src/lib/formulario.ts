/**
 * DMC:    FTT-00-00-30-200A
 * Título: Núcleo › Utilidades › Leitura de campos de formulário
 * BREX:   FTT-00-00-00-022A
 */
/** Texto de um campo do formulário, sem espaços nas pontas; vazio se não for texto. */
export function textoDoCampo(f: FormData, nome: string): string {
  const v = f.get(nome);
  return typeof v === 'string' ? v.trim() : '';
}
