/**
 * DMC:    FTT-30-00-00-200A
 * Título: Comercial › Base › Regras do funil (etapas, alertas)
 * BREX:   FTT-00-00-00-022A
 */
import { compromissoDaEtapa, PENDENTES, statusDoNegocio } from './etapas';
import { ETAPAS_PLANEJADOS, ETAPAS_SOLTOS, ROTULO_ETAPA, type Etapa, type Negocio, type StatusEtapa, type TipoNegocio } from './schemas';

export const DIAS_ALERTA_PARADO = 3;
const MS_DIA = 86_400_000;

export function etapasDoTipo(tipo: TipoNegocio): readonly Etapa[] {
  return tipo === 'planejados' ? ETAPAS_PLANEJADOS : ETAPAS_SOLTOS;
}

/** Etapas em que um cliente do cadastro pode voltar ao funil (Contrato só entra pela emissão do contrato). */
export function etapasDeVoltaAoFunil(tipo: TipoNegocio): readonly Etapa[] {
  return etapasDoTipo(tipo).filter((e) => e !== 'contrato');
}

export function podeVoltarAoFunilEm(tipo: TipoNegocio, etapa: Etapa): boolean {
  return etapasDeVoltaAoFunil(tipo).includes(etapa);
}

export function diasEntre(deIso: string, ateIso: string): number {
  const de = Date.parse(deIso);
  const ate = Date.parse(ateIso);
  if (Number.isNaN(de) || Number.isNaN(ate)) throw new RangeError('Data inválida.');
  return Math.floor((ate - de) / MS_DIA);
}

export type Alerta =
  | { readonly tipo: 'parado'; readonly dias: number }
  | { readonly tipo: 'aprovacao' }
  | { readonly tipo: 'vencido' }
  | { readonly tipo: 'prazo_projeto' }
  | { readonly tipo: 'retomar' }
  | { readonly tipo: 'bloqueio_vencido' };

/** Status em que o próximo passo depende da vendedora (contam como parados). */
const ESPERANDO_VENDEDORA: ReadonlySet<StatusEtapa> = new Set<StatusEtapa>([
  'novo', 'em_contato', 'qualificado', 'a_agendar', 'realizado', 'nao_compareceu', 'cancelado', 'pronto', 'versao_pronta', 'em_negociacao', 'a_emitir', 'emitido',
]);

function compromissoVencido(n: Negocio, agoraIso: string): boolean {
  const c = compromissoDaEtapa(n);
  return c !== undefined && PENDENTES.has(c.status) && c.inicio !== '' && c.inicio.slice(0, 10) < agoraIso.slice(0, 10);
}

/** Alerta das etapas com prazo próprio (nutrição e projeto); undefined se a etapa não tem. */
function alertaDePrazo(n: Negocio, hoje: string): Alerta | null | undefined {
  if (n.etapa === 'nutricao') return n.retomarEm !== undefined && n.retomarEm <= hoje ? { tipo: 'retomar' } : null;
  if (n.etapa !== 'projeto' || n.status !== 'em_desenvolvimento') return undefined;
  return n.prazoProjeto !== undefined && n.prazoProjeto < hoje ? { tipo: 'prazo_projeto' } : null;
}

function alertaParado(n: Negocio, agoraIso: string): Alerta | null {
  const ultimo = n.ultimoContato > n.etapaDesde ? n.ultimoContato : n.etapaDesde;
  const dias = diasEntre(ultimo, agoraIso);
  return ESPERANDO_VENDEDORA.has(statusDoNegocio(n)) && dias >= DIAS_ALERTA_PARADO ? { tipo: 'parado', dias } : null;
}

/** Alerta principal de um negócio aberto, ou null. */
export function alertaDoNegocio(negocio: Negocio, agoraIso: string): Alerta | null {
  if (negocio.situacao !== 'aberto') return null;
  if (negocio.bloqueio) return negocio.bloqueio.previsao < agoraIso.slice(0, 10) ? { tipo: 'bloqueio_vencido' } : null;
  if (negocio.aprovacao?.situacao === 'pendente' && negocio.etapa === 'negociacao') return { tipo: 'aprovacao' };
  if (compromissoVencido(negocio, agoraIso)) return { tipo: 'vencido' };
  const prazo = alertaDePrazo(negocio, agoraIso.slice(0, 10));
  return prazo === undefined ? alertaParado(negocio, agoraIso) : prazo;
}

/** Texto curto do alerta (card e "Para fazer hoje"). */
export function textoDoAlerta(a: Alerta): string {
  switch (a.tipo) {
    case 'aprovacao': return 'Desconto aguardando aprovação';
    case 'vencido': return 'Compromisso passou sem ser marcado';
    case 'prazo_projeto': return 'Projeto passou do prazo';
    case 'retomar': return 'Hora de retomar o contato';
    case 'parado': return `Parado há ${a.dias} dias`;
    case 'bloqueio_vencido': return 'Bloqueio passou da previsão';
  }
}

export type ResultadoMudanca = { readonly ok: true } | { readonly ok: false; readonly motivo: string };

/** Confere se o negócio pode ir para a etapa pedida. */
export function podeMoverPara(negocio: Negocio, destino: Etapa): ResultadoMudanca {
  if (!etapasDoTipo(negocio.tipo).includes(destino)) {
    return { ok: false, motivo: 'Esta etapa não existe neste funil.' };
  }
  if (destino === 'contrato' && negocio.ambientes.filter((a) => a.ativo).length === 0) {
    return { ok: false, motivo: 'Para fechar, o negócio precisa de uma proposta com ambientes.' };
  }
  if (destino === 'contrato' && negocio.aprovacao?.situacao === 'pendente') {
    return { ok: false, motivo: 'Há um desconto esperando aprovação. Resolva antes de fechar.' };
  }
  if (destino === 'contrato' && !negocio.contrato) {
    return { ok: false, motivo: 'O negócio vai para Contrato quando o contrato é emitido na mesa de negociação.' };
  }
  return { ok: true };
}

/** Quem pode pular etapas para a frente (de Lead direto para Negociação, por exemplo). */
const PULA_ETAPAS: ReadonlySet<string> = new Set(['gerente_comercial', 'diretoria']);

/**
 * Regra única para mudar de etapa, valendo na tela do negócio, no Kanban, na Tabela e nos workspaces:
 * voltar ou avançar uma etapa é de qualquer um que edita; pular para a frente é só da gestão.
 * Devolve o motivo do impedimento, ou vazio quando pode.
 */
export function checarMudancaDeEtapa(negocio: Negocio, destino: Etapa, papel: string): string {
  const etapas = etapasDoTipo(negocio.tipo);
  const salto = etapas.indexOf(destino) - etapas.indexOf(negocio.etapa);
  const vaiParaNutricao = destino === 'nutricao';
  if (salto > 1 && !vaiParaNutricao && !PULA_ETAPAS.has(papel)) {
    return `Para ir de ${ROTULO_ETAPA[negocio.etapa]} direto para ${ROTULO_ETAPA[destino]}, use o próximo passo de cada etapa ou peça à gestão.`;
  }
  const r = podeMoverPara(negocio, destino);
  return r.ok ? '' : r.motivo;
}

/** Desconto liberado para emitir orçamento e contrato. */
export function descontoLiberado(negocio: Negocio, aprovaAte: (pct: number) => boolean): boolean {
  if (aprovaAte(negocio.descontoPct)) return true;
  const ap = negocio.aprovacao;
  return ap?.situacao === 'aprovada' && ap.descontoPct >= negocio.descontoPct;
}

/** A primeira versão do projeto é a R0 (versaoProjeto conta as importações: 1 → R0). */
export function rotuloVersao(versaoProjeto: number): string {
  return versaoProjeto > 0 ? `R${versaoProjeto - 1}` : '';
}

/**
 * O título do negócio nasce com o nome do cliente. Quando o nome do cliente muda, os títulos que
 * ainda eram o nome antigo acompanham; um título escrito à mão (diferente do nome) fica como está.
 */
export function titulosComNovoNome(negocios: readonly Negocio[], clienteId: string, nomeAntigo: string, nomeNovo: string): readonly Negocio[] {
  const antigo = nomeAntigo.trim();
  const novo = nomeNovo.trim();
  if (!novo || antigo === novo) return negocios;
  return negocios.map((n) => (n.clienteId === clienteId && n.titulo.trim() === antigo ? { ...n, titulo: novo } : n));
}

// ---------------------------------------------------------------- exclusão (gerente e diretoria)

const EXCLUI: ReadonlySet<string> = new Set(['gerente_comercial', 'diretoria']);

/** Excluir cliente, negócio, arquiteto ou indicador é da gerência comercial e da diretoria. */
export const podeExcluir = (papel: string | undefined): boolean => papel !== undefined && EXCLUI.has(papel);

/**
 * Impedimento para excluir negócios (de um card, ou todos os de um cliente), ou vazio quando pode.
 * Com contrato emitido, só a diretoria exclui. A mesma regra vale no banco (excluir_negocio/excluir_cliente).
 */
export function checarExclusaoDeNegocios(negocios: readonly Negocio[], papel: string | undefined): string {
  if (!podeExcluir(papel)) return 'Só a gerência e a diretoria excluem.';
  if (papel !== 'diretoria' && negocios.some((n) => n.contrato)) return 'Tem contrato emitido: só a diretoria exclui.';
  return '';
}

/** Negócios em que o arquiteto ou indicador aparece (como arquiteto ou como quem trouxe o cliente). */
export function negociosDoEspecificador(negocios: readonly Negocio[], nome: string): readonly Negocio[] {
  return negocios.filter((n) => n.arquiteto === nome || (n.captacaoTipo !== 'vendedora' && n.captacao === nome));
}

/** Impedimento para excluir um arquiteto ou indicador, ou vazio quando pode. */
export function checarExclusaoDeEspecificador(p: { readonly tipo: string; readonly nome: string }, negocios: readonly Negocio[], papel: string | undefined): string {
  if (!podeExcluir(papel)) return 'Só a gerência e a diretoria excluem.';
  if (p.tipo !== 'arquiteto' && p.tipo !== 'indicador') return 'Equipe sai pelo login, em Usuários e acessos.';
  if (p.tipo === 'indicador' && p.nome === 'Diretoria') return 'A opção Diretoria de "Quem indicou" não pode ser excluída.';
  const uso = negociosDoEspecificador(negocios, p.nome).length;
  return uso === 0 ? '' : `Está em ${uso} ${uso === 1 ? 'negócio' : 'negócios'}: troque nesses negócios ou desative o cadastro.`;
}

/** Número do próximo termo aditivo: o do contrato principal com -A1, -A2… (decidido em 15/12). */
export function numeroDoAditivo(numeroPrincipal: string, principalId: string, negocios: readonly Pick<Negocio, 'contrato'>[]): string {
  const ja = negocios.filter((n) => n.contrato?.principalId === principalId).length;
  return `${numeroPrincipal}-A${ja + 1}`;
}

const enderecoComparavel = (e: string): string => e.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * Contratos principais que este negócio pode aditar: do mesmo cliente ou de outro cadastro com o mesmo
 * endereço da obra (pedido de 15/12: "linka pelo endereço da obra"). Os do mesmo endereço vêm primeiro.
 */
export function contratosParaAditivo<N extends Pick<Negocio, 'id' | 'clienteId' | 'contrato'>>(
  negocio: Pick<Negocio, 'id' | 'clienteId'>, negocios: readonly N[], obraDe: (clienteId: string) => string,
): N[] {
  const obra = enderecoComparavel(obraDe(negocio.clienteId));
  const mesmaObra = (n: N) => obra !== '' && enderecoComparavel(obraDe(n.clienteId)) === obra;
  return negocios
    .filter((n) => n.id !== negocio.id && n.contrato !== undefined && n.contrato.principalId === undefined && (n.clienteId === negocio.clienteId || mesmaObra(n)))
    .sort((a, b) => Number(mesmaObra(b)) - Number(mesmaObra(a)) || (b.contrato?.emitidoEm ?? '').localeCompare(a.contrato?.emitidoEm ?? ''));
}
