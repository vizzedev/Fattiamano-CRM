/**
 * DMC:    FTT-00-20-20-400A
 * Título: Núcleo › Layout › Página inicial
 * BREX:   FTT-00-00-00-022A
 */
import type { Perfil } from '@/features/10-acesso';

export function PaginaInicio({ perfil }: { readonly perfil: Perfil }) {
  const primeiroNome = perfil.nome.split(' ')[0] ?? perfil.nome;
  return (
    <section className="mx-auto max-w-5xl">
      <p className="text-sm text-texto-suave">Fattiamano CRM</p>
      <h1 className="mt-1 text-3xl font-semibold">Olá, {primeiroNome}.</h1>
      <p className="mt-2 max-w-xl text-texto-suave">
        O sistema está no ar com login e perfis. Comercial, pós-venda e financeiro entram aqui conforme cada ciclo for aprovado.
      </p>
    </section>
  );
}
