/**
 * DMC:    FTT-30-00-10-330A
 * Título: Comercial › Base › Ações de etapa e de compromisso (agendar, status, classificar)
 * BREX:   FTT-00-00-00-022A
 */
import { compromissoAtual, COMPROMISSO_DA_ETAPA, ROTULO_COMPROMISSO, ROTULO_STATUS, STATUS_INICIAL } from './etapas';
import type { Atividade, Compromisso, Etapa, Negocio, StatusCompromisso, StatusManual, TipoCompromisso } from './schemas';
import { ROTULO_ETAPA } from './schemas';
import { alterarNegocio, auditar, hoje, lerEstado, nomeDoNegocio, novaAtividade, novoId } from './store';

export const DIAS_PRAZO_PROJETO = 15;
export const DIAS_NUTRICAO = 30;
/** Prazo da projetista para a nova versão depois que o cliente pede ajustes. */
export const DIAS_PRAZO_AJUSTES = 7;

const MS_DIA = 86_400_000;
export const emDias = (dias: number, base = hoje()): string => new Date(Date.parse(base) + dias * MS_DIA).toISOString().slice(0, 10);

function comAtividade(n: Negocio, texto: string, autor: string, tipo: Atividade['tipo'] = 'sistema'): Negocio {
  const contato = tipo === 'sistema' ? n.ultimoContato : hoje();
  return { ...n, ultimoContato: contato, atividades: [novaAtividade(texto, autor, tipo), ...n.atividades] };
}

/** Compromisso novo "a agendar" ao entrar numa etapa cujo último compromisso já terminou. */
function abrirCompromisso(n: Negocio, tipo: TipoCompromisso): readonly Compromisso[] {
  const atual = compromissoAtual(n, tipo);
  if (atual && atual.status !== 'realizado' && atual.status !== 'cancelado') return n.compromissos;
  const novo: Compromisso = { id: novoId(), tipo, status: 'a_agendar', inicio: '', duracaoMin: 60, local: '', responsavel: '', observacao: '' };
  return [...n.compromissos, novo];
}

function prazoDaEtapa(etapa: Etapa, atual: string | undefined): string | undefined {
  if (etapa === 'projeto') return emDias(DIAS_PRAZO_PROJETO);
  return etapa === 'ajustes' ? emDias(DIAS_PRAZO_AJUSTES) : atual;
}

/** Leva o negócio para outra etapa, com o status inicial dela. */
export function entrarNaEtapa(n: Negocio, etapa: Etapa, autor: string): Negocio {
  if (n.etapa === etapa) return n;
  const tipo = COMPROMISSO_DA_ETAPA[etapa];
  const base: Negocio = {
    ...n, etapa, etapaDesde: hoje(), status: STATUS_INICIAL[etapa], situacao: 'aberto',
    compromissos: tipo ? abrirCompromisso(n, tipo) : n.compromissos,
    prazoProjeto: prazoDaEtapa(etapa, n.prazoProjeto),
    retomarEm: etapa === 'nutricao' ? emDias(DIAS_NUTRICAO) : n.retomarEm,
  };
  return comAtividade(base, `Movido para ${ROTULO_ETAPA[etapa]}.`, autor);
}

export function irPara(id: string, etapa: Etapa, autor: string): void {
  alterarNegocio(id, (n) => entrarNaEtapa(n, etapa, autor));
}

/** Cliente pediu ajustes depois da apresentação: registra o que mudar e manda para a projetista. */
export function pedirAjustes(id: string, quais: string, autor: string): void {
  alterarNegocio(id, (n) => comAtividade(entrarNaEtapa(n, 'ajustes', autor), `Ajustes pedidos pelo cliente: ${quais}`, autor, 'reuniao'));
  auditar(autor, 'Ajustes pedidos', `${nomeDoNegocio(id)}.`);
}

export function mudarStatusManual(id: string, status: StatusManual, autor: string, nota = ''): void {
  const tipo = status === 'em_contato' || status === 'qualificado' ? 'contato' : 'sistema';
  alterarNegocio(id, (n) => comAtividade({ ...n, status }, `${ROTULO_STATUS[status]}.${nota ? ` ${nota}` : ''}`, autor, tipo));
}

export interface DadosAgendamento {
  readonly inicio: string;
  readonly local: string;
  readonly responsavel: string;
  readonly observacao: string;
}

function trocarCompromisso(n: Negocio, tipo: TipoCompromisso, mudar: (c: Compromisso) => Compromisso): readonly Compromisso[] {
  const atual = compromissoAtual(n, tipo);
  if (!atual) return [...n.compromissos, mudar({ id: novoId(), tipo, status: 'a_agendar', inicio: '', duracaoMin: 60, local: '', responsavel: '', observacao: '' })];
  return n.compromissos.map((c) => (c.id === atual.id ? mudar(c) : c));
}

/** No briefing, quem conduz vira a projetista do negócio, se for uma projetista cadastrada. */
function projetistaDoBriefing(n: Negocio, tipo: TipoCompromisso, responsavel: string): string {
  const ehProjetista = lerEstado().profissionais.some((p) => p.tipo === 'projetista' && p.nome === responsavel);
  return tipo === 'briefing' && ehProjetista ? responsavel : n.projetista;
}

/** Agenda (ou remarca) o compromisso e leva o card para a etapa dele. */
export function agendar(id: string, tipo: TipoCompromisso, d: DadosAgendamento, autor: string): void {
  const etapa: Etapa = tipo;
  alterarNegocio(id, (n0) => {
    const n = entrarNaEtapa(n0, etapa, autor);
    const anterior = compromissoAtual(n, tipo);
    const remarcando = anterior !== undefined && anterior.inicio !== '' && anterior.status !== 'realizado';
    const status: StatusCompromisso = remarcando ? 'remarcado' : 'agendado';
    const fechado = anterior?.status === 'realizado' || anterior?.status === 'cancelado';
    const base: Negocio = fechado ? { ...n, compromissos: abrirCompromisso(n, tipo) } : n;
    const compromissos = trocarCompromisso(base, tipo, (c) => ({ ...c, ...d, status }));
    const quando = `${d.inicio.slice(8, 10)}/${d.inicio.slice(5, 7)} às ${d.inicio.slice(11, 16)}`;
    return comAtividade({ ...base, compromissos, projetista: projetistaDoBriefing(base, tipo, d.responsavel) }, `${ROTULO_COMPROMISSO[tipo]} ${remarcando ? 'remarcada' : 'agendada'} para ${quando} (${d.local}, ${d.responsavel}).`, autor, 'contato');
  });
  auditar(autor, 'Agendamento', `${ROTULO_COMPROMISSO[tipo]} de ${nomeDoNegocio(id)}: ${d.inicio.slice(8, 10)}/${d.inicio.slice(5, 7)}/${d.inicio.slice(0, 4)} às ${d.inicio.slice(11, 16)}.`);
}

/** Briefing realizado manda o projeto para a projetista, com prazo. */
function depoisDeRealizar(n: Negocio, tipo: TipoCompromisso, autor: string): Negocio {
  if (tipo !== 'briefing') return n;
  return entrarNaEtapa(n, 'projeto', autor);
}

const ETAPAS_ANTES_DA_VISITA: ReadonlySet<Etapa> = new Set<Etapa>(['lead', 'visita']);

/** A visita à loja é do cliente: feita num negócio, vale para o outro tipo (planejados e soltos) que ainda não visitou. */
function visitaValeParaOsOutros(id: string, autor: string): void {
  const { negocios } = lerEstado();
  const feito = negocios.find((x) => x.id === id);
  const visita = feito ? compromissoAtual(feito, 'visita') : undefined;
  if (!feito || !visita) return;
  const irmaos = negocios.filter((x) => x.clienteId === feito.clienteId && x.id !== id && x.situacao === 'aberto' && ETAPAS_ANTES_DA_VISITA.has(x.etapa));
  const texto = `Visita à loja feita junto com o negócio de ${feito.tipo === 'planejados' ? 'planejados' : 'móveis soltos'}.`;
  for (const irmao of irmaos) {
    alterarNegocio(irmao.id, (m) => {
      const naVisita = entrarNaEtapa(m, 'visita', autor);
      const compromissos = trocarCompromisso(naVisita, 'visita', (c) => ({ ...c, inicio: visita.inicio, local: visita.local, responsavel: visita.responsavel, status: 'realizado' }));
      return comAtividade({ ...naVisita, compromissos }, texto, autor, 'visita');
    });
  }
}

/** Muda o status do compromisso da etapa atual. */
export function mudarStatusCompromisso(id: string, status: StatusCompromisso, autor: string): void {
  alterarNegocio(id, (n) => {
    const tipo = COMPROMISSO_DA_ETAPA[n.etapa];
    if (!tipo) return n;
    const comNovo = { ...n, compromissos: trocarCompromisso(n, tipo, (c) => ({ ...c, status })) };
    const tipoAtv: Atividade['tipo'] = status === 'realizado' ? (tipo === 'visita' ? 'visita' : 'reuniao') : 'sistema';
    const registrado = comAtividade(comNovo, `${ROTULO_COMPROMISSO[tipo]}: ${ROTULO_STATUS[status].toLowerCase()}.`, autor, tipoAtv);
    return status === 'realizado' ? depoisDeRealizar(registrado, tipo, autor) : registrado;
  });
  const n = lerEstado().negocios.find((x) => x.id === id);
  if (status === 'realizado' && n?.etapa === 'visita') visitaValeParaOsOutros(id, autor);
}

export type Classificacao = 'avancar' | 'nutricao' | 'sem_potencial';

/** Depois da visita: segue (briefing ou proposta), vai para nutrição ou é perdido. */
export function classificarVisita(id: string, destino: Classificacao, autor: string): void {
  alterarNegocio(id, (n) => {
    if (destino === 'sem_potencial') return comAtividade({ ...n, situacao: 'perdido', motivoPerda: 'Sem potencial' }, 'Visita classificada: sem potencial.', autor);
    if (destino === 'nutricao') return entrarNaEtapa(n, 'nutricao', autor);
    return entrarNaEtapa(n, n.tipo === 'planejados' ? 'briefing' : 'negociacao', autor);
  });
}

export function marcarAssinado(id: string, autor: string): void {
  alterarNegocio(id, (n) => comAtividade({ ...n, assinadoEm: hoje(), situacao: 'ganho' }, 'Contrato assinado pelo cliente.', autor));
  auditar(autor, 'Contrato assinado', `${nomeDoNegocio(id)}.`);
}
