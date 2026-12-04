/**
 * DMC:    FTT-30-00-20-420A
 * Título: Comercial › Base › Avatar com iniciais (quem cuida do card, pessoas do negócio)
 * BREX:   FTT-00-00-00-022A
 */

const TAMANHO = { p: 'size-7 text-[11px]', m: 'size-9 text-xs' } as const;

export const iniciais = (nome: string): string => nome.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('');

interface Props {
  /** Nome da pessoa; vazio = falta definir (círculo tracejado com "?"). */
  readonly nome: string;
  /** Frase completa para o título e para leitores de tela ("Gabriel · Projetista"). */
  readonly descricao: string;
  readonly tamanho?: keyof typeof TAMANHO;
  /** Tom do círculo: chumbo (equipe) ou suave (gente de fora, como cliente e arquiteto). */
  readonly tom?: 'chumbo' | 'suave';
}

export function Avatar({ nome, descricao, tamanho = 'p', tom = 'chumbo' }: Props) {
  const base = `flex shrink-0 items-center justify-center rounded-full font-semibold ${TAMANHO[tamanho]}`;
  if (!nome) return <span title={descricao} className={`${base} border-2 border-dashed border-alerta/60 text-alerta`}>?<span className="sr-only">{descricao}</span></span>;
  const cor = tom === 'chumbo' ? 'bg-texto/85 text-superficie shadow-[inset_0_1px_2px_rgb(255_255_255/0.3)]' : 'bg-primaria-suave text-primaria-escura';
  return <span title={descricao} className={`${base} ${cor}`}><span aria-hidden>{iniciais(nome)}</span><span className="sr-only">{descricao}</span></span>;
}
