/**
 * DMC:    FTT-30-90-00-410A
 * Título: Comercial › Promob › Botão "Apresentado" e histórico das versões (R0, R1…) na mesa
 * BREX:   FTT-00-00-00-022A
 */
import { CheckCircle2, History } from 'lucide-react';
import { Botao, Etiqueta, Painel } from '@/components/ui';
import { pode, type Perfil } from '@/features/10-acesso';
import { brl, data } from '@/lib/formato';
import { apresentarVersao } from '../../00-base/acoes-negocio';
import { rotuloVersao } from '../../00-base/logic';
import type { Negocio } from '../../00-base/schemas';
import { ROTULO_SITUACAO_VERSAO, versaoAtualApresentada } from '../versoes';

interface Props {
  readonly negocio: Negocio;
  readonly perfil: Perfil;
  /** Valor negociado agora. */
  readonly total: number;
}

/** "Apresentado": guarda a foto da versão. Depois disso, a próxima importação abre a versão seguinte. */
export function BotaoApresentar({ negocio, perfil, total }: Props) {
  if (negocio.tipo !== 'planejados' || negocio.contrato || negocio.versaoProjeto === 0) return null;
  if (!(pode(perfil, 'mesa', true) || pode(perfil, 'funil', true))) return null;
  const atual = versaoAtualApresentada(negocio);
  const rotulo = rotuloVersao(negocio.versaoProjeto);
  if (atual && Math.abs(atual.total - total) < 0.005) {
    return <span className="flex items-center gap-1.5 text-sm text-sucesso"><CheckCircle2 size={15} aria-hidden /> {rotulo} apresentada em {data(atual.em.slice(0, 10))}</span>;
  }
  return (
    <Botao variante="secundario" className="h-10" title="Guarda a foto desta versão. Importar o Promob depois disso abre a versão seguinte."
      onClick={() => apresentarVersao(negocio.id, total, perfil.nome)}>
      <CheckCircle2 size={16} aria-hidden /> {atual ? `Apresentar a ${rotulo} de novo (valor mudou)` : `Marcar ${rotulo} como apresentada`}
    </Botao>
  );
}

export function PainelVersoes({ negocio }: { readonly negocio: Negocio }) {
  const versoes = [...(negocio.versoes ?? [])].reverse();
  if (versoes.length === 0) return null;
  return (
    <Painel titulo="Versões apresentadas" acao={<History size={16} aria-hidden className="text-texto-suave" />}>
      <ul className="divide-y divide-borda">
        {versoes.map((v) => (
          <li key={v.versao} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
            <span className="font-semibold">{rotuloVersao(v.versao)}</span>
            <Etiqueta tom={v.situacao === 'apresentada' ? 'sucesso' : 'neutro'}>{ROTULO_SITUACAO_VERSAO[v.situacao]}</Etiqueta>
            <span className="min-w-0 flex-1 basis-40 text-xs text-texto-suave">{data(v.em.slice(0, 10))}{v.por ? ` por ${v.por}` : ''} · {v.ambientes.length} {v.ambientes.length === 1 ? 'ambiente' : 'ambientes'}{v.descontoPct > 0 ? ` · ${v.descontoPct.toLocaleString('pt-BR')}% de desconto` : ''}</span>
            <span className="tabular-nums">{brl(v.total)}</span>
          </li>
        ))}
      </ul>
    </Painel>
  );
}
