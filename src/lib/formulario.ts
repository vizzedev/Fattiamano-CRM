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

/** Depois de a tela mostrar os erros, leva a pessoa ao primeiro campo com problema (formulário longo, celular). */
export function irAoPrimeiroErro(form: HTMLFormElement): void {
  requestAnimationFrame(() => {
    const campo = form.querySelector<HTMLElement>('[aria-invalid="true"]');
    campo?.focus({ preventScroll: true });
    campo?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}
