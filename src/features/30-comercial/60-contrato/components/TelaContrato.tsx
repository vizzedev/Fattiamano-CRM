/**
 * DMC:    FTT-30-60-00-400A
 * Título: Comercial › Contrato › Emissão do contrato
 * BREX:   FTT-00-00-00-022A
 */
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { Botao, Painel } from '@/components/ui';
import { papelAprovaDesconto, pode, type Perfil } from '@/features/10-acesso';
import { emitirContrato } from '../../00-base/acoes-negocio';
import { descontoLiberado } from '../../00-base/logic';
import type { Cliente, Negocio } from '../../00-base/schemas';
import { clienteDe, hoje, useComercial, type EstadoComercial } from '../../00-base/store';
import { pagamentoLiberadoDoNegocio, propostaDoNegocio } from '../../30-negociacao/doNegocio';
import { cronograma } from '../../30-negociacao/pagamento';
import { pendenciasParaContrato } from '../../40-clientes/logic';
import { dataPorExtenso, formaDePagamento, memorial, valorComExtenso } from '../logic';
import { montarContrato } from '../modelo';
import { DocumentoContrato } from './DocumentoContrato';
import { Faturamento } from './Faturamento';

function Bloqueio({ titulo, children, voltar }: { readonly titulo: string; readonly children: React.ReactNode; readonly voltar: string }) {
  return (
    <Painel titulo={titulo}>
      <div className="text-sm">{children}</div>
      <Link to={voltar} className="mt-3 inline-block text-sm font-medium text-primaria underline">Resolver agora</Link>
    </Painel>
  );
}

function Documento({ negocio, cliente, estado, numero }: { readonly negocio: Negocio; readonly cliente: Cliente; readonly estado: EstadoComercial; readonly numero: string }) {
  const { config } = estado;
  const p = propostaDoNegocio(negocio, config.parametros);
  if (!p) return null;
  const assinatura = negocio.contrato?.emitidoEm.slice(0, 10) ?? hoje();
  const parcelas = cronograma(p, negocio.pagamento, assinatura);
  const dataExtenso = dataPorExtenso(assinatura);
  const secoes = montarContrato({
    numero, dataExtenso, cliente, empresa: config.empresa, prazos: config.prazos,
    valorTotal: valorComExtenso(p.totalCliente), formaPagamento: formaDePagamento(parcelas, config.contas, negocio.pagamento.modalidade),
  });
  return <DocumentoContrato numero={numero} dataExtenso={dataExtenso} secoes={secoes} memorial={memorial(negocio.ambientes, p.negociado)} negociado={p.negociado} negocio={negocio} cliente={cliente} empresa={config.empresa} />;
}

/** Emitir só depois de informar o faturamento da nota fiscal (integral ou parcial). */
function BotaoEmitir({ negocio, perfil, proximo }: { readonly negocio: Negocio; readonly perfil: Perfil; readonly proximo: string }) {
  const falta = negocio.pagamento.notaFiscalPct === undefined;
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Botao disabled={falta} onClick={() => emitirContrato(negocio.id, perfil.nome)}>Emitir contrato {proximo}</Botao>
      {falta ? <span className="text-xs text-alerta">Informe o faturamento da nota fiscal acima.</span> : null}
    </span>
  );
}

function Barra({ negocio, perfil, proximo }: { readonly negocio: Negocio; readonly perfil: Perfil; readonly proximo: string }) {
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
      {pode(perfil, 'orcamentos', true) ? <BotaoEmitir negocio={negocio} perfil={perfil} proximo={proximo} /> : <span className="text-sm text-texto-suave">Seu perfil não emite contratos.</span>}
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
  return (
    <>
      <FaturamentoDoNegocio negocio={negocio} estado={estado} perfil={perfil} />
      <Barra negocio={negocio} perfil={perfil} proximo={proximo} />
      <Documento negocio={negocio} cliente={cliente} estado={estado} numero={negocio.contrato?.numero ?? proximo} />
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
