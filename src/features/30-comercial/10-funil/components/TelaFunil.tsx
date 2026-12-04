/**
 * DMC:    FTT-30-10-00-400A
 * Título: Comercial › Funil › Quadro do funil
 * BREX:   FTT-00-00-00-022A
 */
import { useMemo, useState, type CSSProperties } from 'react';
import { Zap } from 'lucide-react';
import { usePaginacaoLocal } from '@/lib/usePaginacao';
import { MostrarMais } from '@/components/ui';
import { criaLead, pode, type Perfil } from '@/features/10-acesso';
import { irPara } from '../../00-base/acoes-agenda';
import { ROTULO_PAPEL_ETAPA } from '../../00-base/etapas';
import { AUTOMACAO_ETAPA, doFunil, etapasDoFunil, SLA_ETAPA, type Funil } from '../../00-base/funis';
import { podeMoverPara } from '../../00-base/logic';
import { ROTULO_ETAPA, type Etapa, type Negocio, type PapelDeEtapa } from '../../00-base/schemas';
import { clienteDe, useComercial } from '../../00-base/store';
import { AvisoSoLeitura, SoLeitura } from '../../00-base/components/SoLeitura';
import { propostaDoNegocio } from '../../30-negociacao/doNegocio';
import { CartaoNegocio } from './CartaoNegocio';
import { BarraFunil, FiltroPessoas, type Visao } from './FiltrosFunil';
import { ParaHoje } from './ParaHoje';
import { TabelaFunil } from './TabelaFunil';

const CHAVE_VISAO = 'ftt-visao-funil';
/** Cartões desenhados por coluna antes do "Mostrar mais": coluna cheia não pesa na abertura do funil. */
const CARTOES_POR_VEZ = 20;

/** Estilo com variável CSS (--col: ordem da coluna, usada na entrada em sequência). */
interface EstiloColuna extends CSSProperties {
  readonly '--col': number;
}

type Pastel = 'lilas' | 'ceu' | 'pessego' | 'menta' | 'coral' | 'areia';

/** Cor de cada coluna, no estilo clay: fundo pastel claro e cabeçalho em pílula do mesmo tom. */
const PASTEL_ETAPA: Readonly<Record<Etapa, Pastel>> = {
  lead: 'lilas', visita: 'ceu', briefing: 'pessego', projeto: 'menta', apresentacao: 'lilas',
  ajustes: 'pessego', negociacao: 'coral', contrato: 'menta', nutricao: 'areia',
};

function lerVisao(): Visao {
  try { return localStorage.getItem(CHAVE_VISAO) === 'tabela' ? 'tabela' : 'kanban'; } catch { return 'kanban'; }
}

function gravarVisao(v: Visao): void {
  try { localStorage.setItem(CHAVE_VISAO, v); } catch { /* sem armazenamento: só não lembra */ }
}

export function TelaFunil({ perfil }: { readonly perfil: Perfil }) {
  const { negocios, clientes, config } = useComercial();
  const [funil, setFunil] = useState<Funil>('planejados');
  const [visao, setVisaoEstado] = useState<Visao>(lerVisao);
  const travado = perfil.papel === 'vendedor' || perfil.papel === 'projetista';
  const edita = pode(perfil, 'funil', true);
  const [pessoa, setPessoa] = useState(travado ? perfil.nome.split(' ')[0] ?? '' : '');
  const [aviso, setAviso] = useState('');
  const visiveis = useMemo(
    () => negocios.filter((n) => doFunil(n, funil) && (pessoa === '' || n.vendedora === pessoa || n.projetista === pessoa)),
    [negocios, funil, pessoa],
  );
  const pessoas = [...new Set(negocios.flatMap((n) => [n.vendedora, n.projetista]).filter(Boolean))].sort();
  const carteira = visiveis.filter((n) => n.situacao === 'aberto').reduce((s, n) => s + (propostaDoNegocio(n, config.parametros)?.negociado ?? 0), 0);
  const setVisao = (v: Visao) => { gravarVisao(v); setVisaoEstado(v); };

  function mover(negocioId: string, etapa: Etapa) {
    const n = negocios.find((x) => x.id === negocioId);
    if (!n || n.etapa === etapa || !edita) return;
    const r = podeMoverPara(n, etapa);
    if (!r.ok) { setAviso(r.motivo); return; }
    setAviso('');
    irPara(n.id, etapa, perfil.nome);
  }

  return (
    <section className="flex flex-col gap-4">
      <BarraFunil visao={visao} setVisao={setVisao} funil={funil} setFunil={setFunil} carteira={carteira} bloqueados={visiveis.filter((n) => n.bloqueio).length} podeCriar={criaLead(perfil)} />
      <FiltroPessoas pessoa={pessoa} setPessoa={setPessoa} pessoas={pessoas} travado={travado} />
      <ParaHoje negocios={visiveis} clientes={clientes} responsaveis={config.responsaveis} />
      {aviso ? <p role="alert" className="rounded-lg bg-alerta/10 p-3 text-sm text-alerta">{aviso}</p> : null}
      {edita ? null : <AvisoSoLeitura texto="Seu perfil só vê o funil: dá para abrir os negócios, mas não mudar etapa nem status." />}
      <SoLeitura editar={edita}>
      {visao === 'tabela' ? <TabelaFunil negocios={visiveis} clientes={clientes} mover={mover} /> : (
        <div className="deslizar-x sem-entrada colunas-entram -mx-4 flex gap-4 overflow-x-auto px-4 pt-1 pb-6 md:-mx-8 md:px-8">
          {etapasDoFunil(funil).map((etapa, i) => (
            <Coluna key={etapa} numero={i + 1} etapa={etapa} papel={config.responsaveis[etapa]} negocios={visiveis.filter((n) => n.etapa === etapa)} clientes={clientes} soltar={mover} autor={perfil.nome} />
          ))}
        </div>
      )}
      </SoLeitura>
    </section>
  );
}

interface PropsColuna {
  readonly numero: number;
  readonly etapa: Etapa;
  readonly papel: PapelDeEtapa;
  readonly negocios: readonly Negocio[];
  readonly clientes: ReturnType<typeof useComercial>['clientes'];
  readonly soltar: (id: string, etapa: Etapa) => void;
  readonly autor: string;
}

function Coluna({ numero, etapa, papel, negocios, clientes, soltar, autor }: PropsColuna) {
  const automacao = AUTOMACAO_ETAPA[etapa];
  const pastel = PASTEL_ETAPA[etapa];
  const { visiveis, restantes, mostrarMais } = usePaginacaoLocal(negocios, CARTOES_POR_VEZ);
  const estilo: EstiloColuna = { backgroundColor: `var(--clay-${pastel})`, '--col': numero - 1 };
  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => soltar(e.dataTransfer.getData('text/plain'), etapa)}
      style={estilo}
      className="flex w-68 shrink-0 flex-col gap-2.5 rounded-[1.75rem] p-2.5 shadow-[inset_0_2px_4px_rgb(255_255_255/0.7)]"
    >
      <h2 style={{ backgroundColor: `var(--clay-${pastel}-forte)` }} className="flex items-center justify-between gap-2 rounded-full py-2 pr-2 pl-3 text-sm font-semibold shadow-[0_6px_14px_-6px_rgb(56_61_75/0.3),inset_0_2px_3px_rgb(255_255_255/0.6),inset_0_-2px_4px_rgb(56_61_75/0.08)]">
        <span className="flex items-center gap-1.5"><span className="text-[11px] opacity-60">{numero}</span>{ROTULO_ETAPA[etapa]}</span>
        <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-superficie/55 px-1.5 text-xs">{negocios.length}</span>
      </h2>
      <p className="px-2 text-[11px] text-texto-suave">SLA: <strong className="text-texto">{SLA_ETAPA[etapa]}</strong> · {ROTULO_PAPEL_ETAPA[papel]}</p>
      {automacao ? <p className="mx-1 flex items-start gap-1 rounded-2xl bg-superficie/60 px-2.5 py-1.5 text-[11px] text-primaria-escura"><Zap size={11} aria-hidden className="mt-0.5 shrink-0" />{automacao}</p> : null}
      {negocios.length === 0 ? <p className="px-1 py-4 text-center text-xs text-texto-suave">Arraste um negócio para cá.</p> : null}
      <div className="cascata flex flex-col gap-2.5">
        {visiveis.map((n) => <CartaoNegocio key={n.id} negocio={n} cliente={clienteDe(clientes, n.clienteId)} autor={autor} />)}
      </div>
      <MostrarMais restantes={restantes} mostrarMais={mostrarMais} automatico={false} />
    </div>
  );
}
