/**
 * DMC:    FTT-40-10-10-400A
 * Título: Operação › Funil › Quadro da operação por etapa, no mesmo desenho e comportamento do funil comercial
 * BREX:   FTT-00-00-00-022A
 *
 * Barra com o valor em obra, filtros de pessoas e visão (no endereço), "Para fazer hoje" recolhido e o
 * quadro arrastável: a obra anda uma etapa por vez, com confirmação, e a coluna recusa o que a regra barra.
 */
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { brl } from '@/lib/formato';
import { useContagem } from '@/lib/useContagem';
import { colunaComPrevia, FiltroPessoas, LinhaDeFiltros, naOrdemDaPrevia, QuadroArrastavel, SeletorVisao, useAteOFundo, useRolarQuadro, type Previa } from '@/features/30-comercial';
import { abrirEtapa, useEntrouPorTransicao } from '@/features/30-comercial';
import { useFiltroOp } from '../useFiltroOp';
import { checarMovimento, parada, proximaEtapa } from '../logic';
import { ETAPAS_OP, ROTULO_ETAPA_OP, type EtapaOp, type Obra } from '../schemas';
import { moverPara, useObras } from '../store';
import { AvisoExemplo } from './AvisoExemplo';
import { CartaoObraFlutuante } from './CartaoObra';
import { ColunaOp } from './ColunaOp';
import { ParaHojeOp } from './ParaHojeOp';
import { TabelaOp } from './TabelaOp';

const etapaDoAlvo = (alvo: string): EtapaOp | undefined => ETAPAS_OP.find((e) => `etapa:${e}` === alvo);

function daColuna(obras: readonly Obra[], etapa: EtapaOp, previa: Previa | null): readonly Obra[] {
  const coluna = `etapa:${etapa}`;
  return naOrdemDaPrevia(obras.filter((o) => colunaComPrevia(o.id, `etapa:${o.etapa}`, previa) === coluna), coluna, previa);
}

function BarraOp({ emObra, paradas }: { readonly emObra: number; readonly paradas: number }) {
  const contando = useContagem(emObra);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="leading-tight">
        <span className="block text-[11px] tracking-wide text-texto-suave uppercase">Em obra</span>
        <strong className="tabular-nums"><span className="sr-only">{brl(emObra)}</span><span aria-hidden>{brl(contando)}</span></strong>
      </p>
      {paradas > 0 ? <span className="flex h-8 items-center gap-1.5 rounded-full bg-erro/10 px-3 text-sm font-semibold text-erro" title="Obras além do prazo da etapa"><AlertTriangle size={14} aria-hidden /> {paradas} parada{paradas > 1 ? 's' : ''}</span> : null}
    </div>
  );
}

function ArrasteOp({ obras, mover, children }: { readonly obras: readonly Obra[]; readonly mover: (id: string, e: EtapaOp) => void; readonly children: (previa: Previa | null) => ReactNode }) {
  const achar = (id: string) => obras.find((o) => o.id === id);
  const motivo = (id: string, alvo: string) => { const o = achar(id); const e = etapaDoAlvo(alvo); return o && e && o.etapa !== e ? checarMovimento(o, e) : ''; };
  const flutuante = (id: string) => { const o = achar(id); return o ? <CartaoObraFlutuante obra={o} /> : null; };
  const nomeDaColuna = (alvo: string) => { const e = etapaDoAlvo(alvo); return e ? ROTULO_ETAPA_OP[e] : alvo; };
  return (
    <QuadroArrastavel habilitado motivo={motivo} soltar={(id, alvo) => { const e = etapaDoAlvo(alvo); if (e) mover(id, e); }} posicionar={() => undefined}
      colunaDe={(id) => `etapa:${achar(id)?.etapa ?? ''}`} flutuante={flutuante} nomeDoCard={(id) => achar(id)?.cliente ?? 'obra'} nomeDaColuna={nomeDaColuna}>
      {children}
    </QuadroArrastavel>
  );
}

export function TelaFunilOp() {
  const obras = useObras();
  const filtro = useFiltroOp();
  const quadro = useRef<HTMLDivElement>(null);
  const navegar = useNavigate();
  const semEntrada = useEntrouPorTransicao();
  const [aviso, setAviso] = useState('');
  const { filtrar } = filtro;
  const visiveis = useMemo(() => obras.filter(filtrar), [obras, filtrar]);
  const pessoas = [...new Set(obras.flatMap((o) => [o.vendedora, o.projetista]))].sort();
  const nomesClientes = [...new Set(obras.map((o) => o.cliente))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const ativas = visiveis.filter((o) => o.etapa !== 'finalizado');
  useAteOFundo(quadro, filtro.visao);
  useRolarQuadro(quadro, filtro.visao);

  function mover(id: string, etapa: EtapaOp) {
    const o = obras.find((x) => x.id === id);
    if (!o || o.etapa === etapa) return;
    const motivo = checarMovimento(o, etapa);
    setAviso(motivo);
    if (!motivo) moverPara(id, etapa);
  }
  const endereco = (e: EtapaOp) => `/operacao/etapa/${e}${filtro.busca}`;
  const abrir = (e: EtapaOp, pilula: HTMLElement) => void abrirEtapa(pilula, () => void navegar(endereco(e)));
  const avancar = (id: string) => { const o = obras.find((x) => x.id === id); if (o) mover(id, proximaEtapa(o.etapa)); };

  return (
    <section data-funil className={`flex flex-col gap-4 ${semEntrada ? 'sem-entrada-dupla' : ''}`}>
      <BarraOp emObra={ativas.reduce((s, o) => s + o.valorContrato, 0)} paradas={ativas.filter(parada).length} />
      <LinhaDeFiltros>
        <FiltroPessoas escolhidas={filtro.pessoas} mudar={(p) => filtro.mudar({ pessoas: p })} pessoas={pessoas} travado={false}
          clientes={nomesClientes} clientesEscolhidos={filtro.clientes} mudarClientes={(c) => filtro.mudar({ clientes: c })} limpar={() => filtro.mudar({ pessoas: [], clientes: [] })} />
        <SeletorVisao visao={filtro.visao} setVisao={(visao) => filtro.mudar({ visao })} rotuloQuadro="Kanban" />
      </LinhaDeFiltros>
      <ParaHojeOp obras={ativas} />
      <AvisoExemplo>O negócio entra aqui sozinho quando o contrato é assinado. Clique numa obra para ver pedidos, frete, montagem e entrega.</AvisoExemplo>
      {aviso ? <p role="alert" className="rounded-lg bg-alerta/10 p-3 text-sm text-alerta">{aviso}</p> : null}
      {filtro.visao === 'tabela' ? <TabelaOp obras={visiveis} mover={mover} /> : (
        <ArrasteOp obras={visiveis} mover={mover}>
          {(previa) => (<div ref={quadro} className="quadro-rolavel deslizar-x sem-entrada colunas-entram -mx-4 flex gap-4 overflow-x-auto px-4 pt-1 pb-6 md:-mx-8 md:px-8">
            {ETAPAS_OP.map((e, i) => <ColunaOp key={e} numero={i + 1} etapa={e} obras={daColuna(visiveis, e, previa)} avancar={avancar} endereco={endereco(e)} abrir={abrir} />)}
          </div>)}
        </ArrasteOp>
      )}
    </section>
  );
}
