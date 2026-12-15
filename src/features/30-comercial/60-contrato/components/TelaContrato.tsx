/**
 * DMC:    FTT-30-60-00-400A
 * Título: Comercial › Contrato › Emissão do contrato
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { Botao, Painel } from '@/components/ui';
import { papelAprovaDesconto, pode, type Perfil } from '@/features/10-acesso';
import { emitirContrato } from '../../00-base/acoes-negocio';
import { contratosParaAditivo, descontoLiberado, numeroDoAditivo } from '../../00-base/logic';
import type { Cliente, Negocio } from '../../00-base/schemas';
import { clienteDe, hoje, useComercial, type EstadoComercial } from '../../00-base/store';
import { pagamentoLiberadoDoNegocio, propostaDoNegocio } from '../../30-negociacao/doNegocio';
import { cronograma } from '../../30-negociacao/pagamento';
import { pendenciasParaContrato } from '../../40-clientes/logic';
import { dataPorExtenso, formaDePagamento, memorial, valorComExtenso } from '../logic';
import { montarAditivo, montarContrato } from '../modelo';
import { DocumentoContrato } from './DocumentoContrato';
import { Faturamento } from './Faturamento';
import { EscolhaAditivo } from './EscolhaAditivo';

function Bloqueio({ titulo, children, voltar }: { readonly titulo: string; readonly children: React.ReactNode; readonly voltar: string }) {
  return (
    <Painel titulo={titulo}>
      <div className="text-sm">{children}</div>
      <Link to={voltar} className="mt-3 inline-block text-sm font-medium text-primaria underline">Resolver agora</Link>
    </Painel>
  );
}

interface PropsDocumento {
  readonly negocio: Negocio;
  readonly cliente: Cliente;
  readonly estado: EstadoComercial;
  readonly numero: string;
  /** Termo aditivo: o negócio do contrato principal. */
  readonly principal: Negocio | undefined;
}

function Documento({ negocio, cliente, estado, numero, principal }: PropsDocumento) {
  const { config } = estado;
  const p = propostaDoNegocio(negocio, config.parametros);
  if (!p) return null;
  const assinatura = negocio.contrato?.emitidoEm.slice(0, 10) ?? hoje();
  const parcelas = cronograma(p, negocio.pagamento, assinatura);
  const dataExtenso = dataPorExtenso(assinatura);
  const dados = {
    numero, dataExtenso, cliente, empresa: config.empresa, prazos: config.prazos,
    valorTotal: valorComExtenso(p.totalCliente), formaPagamento: formaDePagamento(parcelas, config.contas, negocio.pagamento.modalidade),
  };
  const original = principal?.contrato ? { numero: principal.contrato.numero, dataExtenso: dataPorExtenso(principal.contrato.emitidoEm.slice(0, 10)) } : undefined;
  const secoes = original ? montarAditivo(dados, original) : montarContrato(dados);
  return <DocumentoContrato numero={numero} dataExtenso={dataExtenso} secoes={secoes} memorial={memorial(negocio.ambientes, p.negociado)} negociado={p.negociado} negocio={negocio} cliente={cliente} empresa={config.empresa} aditivoDe={original?.numero} />;
}

/** Emitir só depois de informar o faturamento da nota fiscal (integral ou parcial). */
/** Contrato novo ou aditivo: undefined enquanto a pessoa não escolheu (só quando há contrato para aditar). */
type Escolha = string | null | undefined;

interface PropsEmitir {
  readonly negocio: Negocio;
  readonly perfil: Perfil;
  readonly proximo: string;
  readonly escolha: Escolha;
}

/** O que ainda falta informar antes de emitir. */
function faltaParaEmitir(negocio: Negocio, escolha: Escolha): string {
  if (escolha === undefined) return 'Escolha acima se é contrato novo ou aditivo.';
  return negocio.pagamento.notaFiscalPct === undefined ? 'Informe o faturamento da nota fiscal acima.' : '';
}

/** Emitir só depois de informar o faturamento da nota fiscal (e, quando há contrato do mesmo endereço, se é aditivo). */
function BotaoEmitir({ negocio, perfil, proximo, escolha }: PropsEmitir) {
  const falta = faltaParaEmitir(negocio, escolha);
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Botao disabled={falta !== ''} onClick={() => emitirContrato(negocio.id, perfil.nome, escolha ?? undefined)}>{escolha ? `Emitir aditivo ${proximo}` : `Emitir contrato ${proximo}`}</Botao>
      {falta ? <span className="text-xs text-alerta">{falta}</span> : null}
    </span>
  );
}

function Barra({ negocio, perfil, proximo, escolha }: PropsEmitir) {
  if (negocio.contrato) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-texto-suave">Emitido por {negocio.contrato.emitidoPor}. Para salvar em PDF, escolha “Salvar como PDF” na janela de impressão.</p>
        <Botao onClick={() => window.print()}><Printer size={16} aria-hidden /> Imprimir ou salvar PDF</Botao>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="text-sm text-texto-suave">Prévia. Ao emitir, o contrato recebe o número {proximo} e fica registrado no histórico.</p>
      {pode(perfil, 'orcamentos', true) ? <BotaoEmitir negocio={negocio} perfil={perfil} proximo={proximo} escolha={escolha} /> : <span className="text-sm text-texto-suave">Seu perfil não emite contratos.</span>}
    </div>
  );
}

function FaturamentoDoNegocio({ negocio, estado, perfil }: { readonly negocio: Negocio; readonly estado: EstadoComercial; readonly perfil: Perfil }) {
  const total = propostaDoNegocio(negocio, estado.config.parametros)?.totalCliente ?? 0;
  return <Faturamento negocio={negocio} total={total} autor={perfil.nome} soLeitura={negocio.contrato !== undefined || !pode(perfil, 'orcamentos', true)} />;
}

function Conteudo({ negocio, cliente, estado, perfil, voltar }: { readonly negocio: Negocio; readonly cliente: Cliente; readonly estado: EstadoComercial; readonly perfil: Perfil; readonly voltar: string }) {
  const faltas = pendenciasParaContrato(cliente);
  const liberado = negocio.contrato !== undefined || descontoLiberado(negocio, (pct) => papelAprovaDesconto(perfil.papel, pct));
  const proximo = `${String(estado.config.proximoContrato).padStart(5, '0')}/${new Date().getFullYear()}`;
  if (!liberado) return <Bloqueio titulo="Desconto ainda não aprovado" voltar={voltar}>O desconto de {negocio.descontoPct}% precisa de aprovação antes do contrato.</Bloqueio>;
  if (!pagamentoLiberadoDoNegocio(negocio, estado.config.parametros, perfil.papel)) {
    return <Bloqueio titulo="Pagamento fora do padrão sem aprovação" voltar={voltar}>A condição de pagamento está fora do padrão. Peça a aprovação na mesa; a gerência comercial ou a diretoria decide.</Bloqueio>;
  }
  const zerados = negocio.contrato ? [] : negocio.ambientes.filter((a) => a.ativo && a.custoFabrica <= 0).map((a) => a.nome);
  if (zerados.length > 0) return <Bloqueio titulo="Ambiente sem valor" voltar={voltar}>Sem valor: {zerados.join(', ')}. Desmarque ou importe o PROMOB de novo antes de emitir.</Bloqueio>;
  if (faltas.length > 0) return <Bloqueio titulo="Cadastro do cliente incompleto" voltar={`/comercial/clientes/${cliente.id}`}>Falta: {faltas.join(', ')}.</Bloqueio>;
  return <Emissao negocio={negocio} cliente={cliente} estado={estado} perfil={perfil} proximo={proximo} />;
}

interface PropsEmissao {
  readonly negocio: Negocio;
  readonly cliente: Cliente;
  readonly estado: EstadoComercial;
  readonly perfil: Perfil;
  readonly proximo: string;
}

/** Contrato principal (quando é aditivo) e o número que o documento leva. */
function alvoDaEmissao(negocio: Negocio, escolha: Escolha, negocios: readonly Negocio[], proximo: string): { readonly principal: Negocio | undefined; readonly numero: string } {
  const principalId = negocio.contrato ? negocio.contrato.principalId : escolha;
  const principal = principalId ? negocios.find((n) => n.id === principalId) : undefined;
  if (negocio.contrato) return { principal, numero: negocio.contrato.numero };
  return { principal, numero: principal?.contrato ? numeroDoAditivo(principal.contrato.numero, principal.id, negocios) : proximo };
}

/** Faturamento, contrato novo ou aditivo, botão de emitir e a prévia do documento. */
function Emissao({ negocio, cliente, estado, perfil, proximo }: PropsEmissao) {
  const obraDe = (id: string): string => estado.clientes.find((c) => c.id === id)?.enderecoObra ?? '';
  const candidatos = negocio.contrato ? [] : contratosParaAditivo(negocio, estado.negocios, obraDe);
  const [escolhida, setEscolhida] = useState<Escolha>(undefined);
  // Sem contrato para aditar, é contrato novo sem perguntar.
  const escolha: Escolha = candidatos.length === 0 ? null : escolhida;
  const { principal, numero } = alvoDaEmissao(negocio, escolha, estado.negocios, proximo);
  const nomeDe = (n: Negocio): string => estado.clientes.find((c) => c.id === n.clienteId)?.nome ?? n.titulo;
  return (
    <>
      {candidatos.length > 0 ? <EscolhaAditivo candidatos={candidatos.map((n) => ({ id: n.id, numero: n.contrato?.numero ?? '', titulo: `${nomeDe(n)} · ${n.titulo}` }))} escolha={escolha} escolher={setEscolhida} /> : null}
      <FaturamentoDoNegocio negocio={negocio} estado={estado} perfil={perfil} />
      <Barra negocio={negocio} perfil={perfil} proximo={numero} escolha={escolha} />
      <Documento negocio={negocio} cliente={cliente} estado={estado} numero={numero} principal={principal} />
    </>
  );
}

export function TelaContrato({ perfil }: { readonly perfil: Perfil }) {
  const { id } = useParams();
  const estado = useComercial();
  const negocio = estado.negocios.find((n) => n.id === id);
  const cliente = clienteDe(estado.clientes, negocio?.clienteId);
  if (!negocio || !cliente) return <p className="text-texto-suave">Negócio não encontrado.</p>;
  const voltar = `/comercial/negocios/${negocio.id}/proposta`;
  return (
    <section className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-4">
      <Link to={voltar} className="flex items-center gap-1 text-sm text-texto-suave hover:text-texto"><ArrowLeft size={14} aria-hidden /> Mesa de negociação</Link>
      <h1 className="text-2xl font-semibold">Contrato · {negocio.tipo === 'planejados' ? 'Planejados' : 'Móveis soltos'}</h1>
      <Conteudo negocio={negocio} cliente={cliente} estado={estado} perfil={perfil} voltar={voltar} />
    </section>
  );
}
