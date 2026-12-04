/**
 * DMC:    FTT-30-10-00-400A
 * Título: Comercial › Funil › Quadro do funil
 * BREX:   FTT-00-00-00-022A
 *
 * Funil, pessoa e visão vêm do endereço (voltar e recarregar não perdem o filtro). Clicar no
 * cabeçalho de uma etapa abre o workspace dela, com transição.
 */
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { criaLead, pode, type Perfil } from '@/features/10-acesso';
import { irPara } from '../../00-base/acoes-agenda';
import { doFunil, etapasDoFunil } from '../../00-base/funis';
import { checarMudancaDeEtapa } from '../../00-base/logic';
import { ROTULO_ETAPA, type Etapa } from '../../00-base/schemas';
import { clienteDe, useComercial } from '../../00-base/store';
import { AvisoSoLeitura, SoLeitura } from '../../00-base/components/SoLeitura';
import { propostaDoNegocio } from '../../30-negociacao/doNegocio';
import { etapaDaRota } from '../logic';
import { abrirEtapa, useEntrouPorTransicao } from '../transicao';
import { useContextoFunil, useMemoriaDeRolagem } from '../useContextoFunil';
import { useAteOFundo } from '../useAteOFundo';
import { QuadroArrastavel } from './Arraste';
import { CartaoFlutuante } from './CartaoNegocio';
import { ColunaFunil } from './ColunaFunil';
import { BarraFunil, FiltroPessoas, LinhaDeFiltros, SeletorFunil, SeletorVisao } from './FiltrosFunil';
import { ParaHoje } from './ParaHoje';
import { TabelaFunil } from './TabelaFunil';

const etapaDoAlvo = (alvo: string): Etapa | undefined => etapaDaRota(alvo.replace(/^etapa:/, ''));

interface PropsArraste {
  readonly perfil: Perfil;
  readonly edita: boolean;
  readonly mover: (id: string, etapa: Etapa) => void;
  readonly children: ReactNode;
}

/** Arraste entre as etapas do funil, com as mesmas regras do mover (pular etapa só a gestão). */
function ArrasteDoFunil({ perfil, edita, mover, children }: PropsArraste) {
  const { negocios, clientes } = useComercial();
  const achar = (id: string) => negocios.find((n) => n.id === id);
  const motivo = (id: string, alvo: string) => {
    const n = achar(id);
    const destino = etapaDoAlvo(alvo);
    return n && destino && n.etapa !== destino ? checarMudancaDeEtapa(n, destino, perfil.papel) : '';
  };
  const flutuante = (id: string) => { const n = achar(id); return n ? <CartaoFlutuante negocio={n} cliente={clienteDe(clientes, n.clienteId)} autor={perfil.nome} /> : null; };
  const nomeDoCard = (id: string) => { const n = achar(id); return n ? clienteDe(clientes, n.clienteId)?.nome ?? n.titulo : 'card'; };
  const nomeDaColuna = (alvo: string) => { const e = etapaDoAlvo(alvo); return e ? ROTULO_ETAPA[e] : alvo; };
  return (
    <QuadroArrastavel habilitado={edita} motivo={motivo} soltar={(id, alvo) => { const e = etapaDoAlvo(alvo); if (e) mover(id, e); }} colunaDe={(id) => `etapa:${achar(id)?.etapa ?? ''}`} flutuante={flutuante} nomeDoCard={nomeDoCard} nomeDaColuna={nomeDaColuna}>
      {children}
    </QuadroArrastavel>
  );
}

export function TelaFunil({ perfil }: { readonly perfil: Perfil }) {
  const { negocios, clientes, config } = useComercial();
  const ctx = useContextoFunil(perfil);
  const navegar = useNavigate();
  const quadro = useRef<HTMLDivElement>(null);
  const semEntrada = useEntrouPorTransicao();
  const edita = pode(perfil, 'funil', true);
  const [aviso, setAviso] = useState('');
  const { funil, filtrar } = ctx;
  const visiveis = useMemo(() => negocios.filter((n) => doFunil(n, funil) && filtrar(n)), [negocios, funil, filtrar]);
  const pessoas = [...new Set(negocios.flatMap((n) => [n.vendedora, n.projetista]).filter(Boolean))].sort();
  const carteira = visiveis.filter((n) => n.situacao === 'aberto').reduce((s, n) => s + (propostaDoNegocio(n, config.parametros)?.negociado ?? 0), 0);
  useMemoriaDeRolagem(`ftt-funil:${ctx.busca}`, quadro);
  useAteOFundo(quadro, ctx.visao);

  function mover(negocioId: string, etapa: Etapa) {
    const n = negocios.find((x) => x.id === negocioId);
    if (!n || n.etapa === etapa || !edita) return;
    const motivo = checarMudancaDeEtapa(n, etapa, perfil.papel);
    setAviso(motivo);
    if (!motivo) irPara(n.id, etapa, perfil.nome);
  }
  const endereco = (etapa: Etapa) => `/comercial/etapa/${etapa}${ctx.busca}`;
  const abrir = (etapa: Etapa, pilula: HTMLElement) => void abrirEtapa(pilula, () => void navegar(endereco(etapa)));

  return (
    <section data-funil className={`flex flex-col gap-4 ${semEntrada ? 'sem-entrada-dupla' : ''}`}>
      <BarraFunil carteira={carteira} bloqueados={visiveis.filter((n) => n.bloqueio).length} podeCriar={criaLead(perfil)} />
      <LinhaDeFiltros pessoas={<FiltroPessoas pessoa={ctx.pessoa} setPessoa={(pessoa) => ctx.mudar({ pessoa })} pessoas={pessoas} travado={ctx.travado} rotuloTravado={ctx.rotuloTravado} />}>
        <SeletorVisao visao={ctx.visao} setVisao={(visao) => ctx.mudar({ visao })} rotuloQuadro="Kanban" />
        <SeletorFunil funil={funil} setFunil={(f) => ctx.mudar({ funil: f })} />
      </LinhaDeFiltros>
      <ParaHoje negocios={visiveis} clientes={clientes} responsaveis={config.responsaveis} />
      {aviso ? <p role="alert" className="rounded-lg bg-alerta/10 p-3 text-sm text-alerta">{aviso}</p> : null}
      {edita ? null : <AvisoSoLeitura texto="Seu perfil só vê o funil: dá para abrir os negócios, mas não mudar etapa nem status." />}
      <SoLeitura editar={edita}>
      {ctx.visao === 'tabela' ? <TabelaFunil negocios={visiveis} clientes={clientes} mover={mover} etapaPara={endereco} /> : (
        <ArrasteDoFunil perfil={perfil} edita={edita} mover={mover}>
          <div ref={quadro} className="deslizar-x sem-entrada colunas-entram -mx-4 flex gap-4 overflow-x-auto px-4 pt-1 pb-6 md:-mx-8 md:px-8">
            {etapasDoFunil(funil).map((etapa, i) => (
              <ColunaFunil key={etapa} numero={i + 1} etapa={etapa} papel={config.responsaveis[etapa]} negocios={visiveis.filter((n) => n.etapa === etapa)} clientes={clientes} autor={perfil.nome} endereco={endereco(etapa)} abrir={abrir} />
            ))}
          </div>
        </ArrasteDoFunil>
      )}
      </SoLeitura>
    </section>
  );
}
