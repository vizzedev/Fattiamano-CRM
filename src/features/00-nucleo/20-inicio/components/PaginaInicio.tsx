/**
 * DMC:    FTT-00-20-20-400A
 * Título: Núcleo › Início › Página inicial: relógio e calendário com avisos ao lado; dicas e atualizações em faixas inteiras
 * BREX:   FTT-00-00-00-022A
 */
import type { Perfil } from '@/features/10-acesso';
import { Calendario } from './Calendario';
import { Insights } from './Insights';
import { MuralAvisos } from './MuralAvisos';
import { Novidades } from './Novidades';
import { Relogio } from './Relogio';

function saudacao(hora: number): string {
  if (hora < 12) return 'Bom dia';
  return hora < 18 ? 'Boa tarde' : 'Boa noite';
}

const HORA_CG = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Campo_Grande', hour: 'numeric', hourCycle: 'h23' });

export function PaginaInicio({ perfil }: { readonly perfil: Perfil }) {
  const primeiroNome = perfil.nome.split(' ')[0] ?? perfil.nome;
  return (
    <section className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-5">
      <h1 className="text-3xl font-semibold">{saudacao(Number(HORA_CG.format(new Date())))}, {primeiroNome}.</h1>
      <div className="cascata grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-5">
          <Relogio />
          <Calendario />
        </div>
        {/* No computador, o mural acompanha a altura do relógio + calendário e rola por dentro. */}
        <div className="relative lg:col-span-2">
          <div className="md:absolute md:inset-0"><MuralAvisos perfil={perfil} /></div>
        </div>
      </div>
      <Insights papel={perfil.papel} />
      <Novidades />
    </section>
  );
}
