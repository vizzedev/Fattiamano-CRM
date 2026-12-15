/**
 * DMC:    FTT-10-20-00-200A
 * Título: Identidade e acesso › Permissões › Recursos, matriz de partida e a regra "pode ver / pode editar"
 * BREX:   FTT-00-00-00-022A
 *
 * A diretoria ajusta a matriz na tela Usuários e acessos (tabela permissoes no banco).
 * A matriz de partida abaixo é a mesma da migração 20261203000005 e vale enquanto o banco não responde.
 */
import { NIVEIS, type Acessos, type Nivel, type Papel } from '../10-sessao/schemas';

export { NIVEIS, type Acessos, type Nivel };

export const ROTULO_NIVEL: Readonly<Record<Nivel, string>> = { nenhum: 'Não vê', ver: 'Vê', editar: 'Edita' };

export interface Recurso {
  readonly id: string;
  readonly grupo: string;
  readonly rotulo: string;
  /** O que "editar" libera, em palavras simples. */
  readonly editar: string;
  /** Recursos em que só a diretoria edita: os outros perfis podem no máximo ver. */
  readonly soVer?: boolean;
  /** Só estes perfis (e a diretoria) podem receber o recurso; para os outros, vale "não vê" mesmo que o banco diga outra coisa. */
  readonly papeis?: readonly Papel[];
}

export const RECURSOS: readonly Recurso[] = [
  { id: 'funil', grupo: 'Comercial', rotulo: 'Funil comercial', editar: 'Criar leads, mudar etapa e status, registrar contato' },
  { id: 'agenda', grupo: 'Comercial', rotulo: 'Agenda e projetistas', editar: 'Agendar, confirmar e remarcar compromissos' },
  { id: 'rotina', grupo: 'Comercial', rotulo: 'Rotina & Tarefas', editar: 'Concluir tarefas do dia' },
  { id: 'clientes', grupo: 'Comercial', rotulo: 'Clientes', editar: 'Cadastrar e alterar clientes' },
  { id: 'especificadores', grupo: 'Comercial', rotulo: 'Especificadores e equipe', editar: 'Cadastrar arquitetos, indicadores e equipe' },
  { id: 'mesa', grupo: 'Negociação', rotulo: 'Mesa de negociação', editar: 'Desconto, pagamento e pedir aprovação' },
  // Pedido de 15/12: a DRE da mesa é só da gerência comercial e da diretoria (antes a vendedora via).
  { id: 'dre', grupo: 'Negociação', rotulo: 'DRE da mesa', editar: '', soVer: true, papeis: ['gerente_comercial'] },
  { id: 'aprovacoes', grupo: 'Negociação', rotulo: 'Aprovações de desconto', editar: 'Aprovar ou recusar (dentro da alçada)' },
  { id: 'orcamentos', grupo: 'Negociação', rotulo: 'Orçamentos e contratos', editar: 'Gerar orçamento e emitir contrato' },
  { id: 'fila', grupo: 'Projetos', rotulo: 'Fila de orçamentos', editar: 'Pedir, pegar e encerrar pedidos' },
  { id: 'briefing', grupo: 'Projetos', rotulo: 'Briefing', editar: 'Preencher o briefing do cliente' },
  { id: 'modelo_briefing', grupo: 'Projetos', rotulo: 'Modelo do briefing', editar: 'Mudar as perguntas do briefing' },
  { id: 'promob', grupo: 'Projetos', rotulo: 'Importação PROMOB', editar: 'Importar arquivos e criar versões' },
  { id: 'cores', grupo: 'Projetos', rotulo: 'Catálogo de cores', editar: 'Cadastrar e desativar cores' },
  { id: 'gestao', grupo: 'Gestão', rotulo: 'Painéis, comissões e auditoria', editar: '', soVer: true },
  { id: 'parametros', grupo: 'Gestão', rotulo: 'Parâmetros e regras', editar: '', soVer: true },
  { id: 'avisos', grupo: 'Gestão', rotulo: 'Avisos da tela inicial', editar: 'Publicar e arquivar avisos' },
];

const E = 'editar';
const V = 'ver';

/** Matriz de partida por perfil (sem linha = não vê). A diretoria sempre pode tudo. */
const PADRAO: Readonly<Record<Exclude<Papel, 'diretoria'>, Acessos>> = {
  gerente_comercial: {
    funil: E, agenda: E, rotina: E, clientes: E, especificadores: E, mesa: E, dre: V, aprovacoes: E, orcamentos: E,
    fila: E, briefing: E, modelo_briefing: V, promob: E, cores: V, gestao: V, parametros: V, avisos: E,
  },
  vendedor: {
    funil: E, agenda: E, rotina: E, clientes: E, especificadores: E, mesa: E, dre: V, orcamentos: E,
    fila: V, briefing: E, promob: V, cores: V,
  },
  projetista: {
    funil: E, agenda: E, rotina: E, clientes: V, especificadores: V, mesa: V, orcamentos: V,
    fila: E, briefing: E, modelo_briefing: V, promob: E, cores: V,
  },
  supervisao_tecnica: {
    funil: V, agenda: V, rotina: V, clientes: V, especificadores: V, mesa: V, orcamentos: V,
    fila: E, briefing: E, modelo_briefing: E, promob: E, cores: E,
  },
  financeiro: {},
  coordenacao_pos_venda: { avisos: E },
  montador: {},
};

export const PAPEIS_DA_MATRIZ = Object.keys(PADRAO).filter((p): p is Exclude<Papel, 'diretoria'> => p !== 'diretoria');

export function acessosPadrao(papel: Papel): Acessos {
  return papel === 'diretoria' ? {} : PADRAO[papel];
}

export interface QuemAcessa {
  readonly papel: Papel;
  readonly acessos?: Acessos | undefined;
}

/** O recurso pode ser dado a este perfil? (a diretoria sempre pode) */
export function recursoPermitido(recurso: string, papel: Papel): boolean {
  const papeis = RECURSOS.find((r) => r.id === recurso)?.papeis;
  return papel === 'diretoria' || papeis === undefined || papeis.includes(papel);
}

export function nivelDe(quem: QuemAcessa, recurso: string): Nivel {
  if (quem.papel === 'diretoria') return 'editar';
  if (!recursoPermitido(recurso, quem.papel)) return 'nenhum';
  return (quem.acessos ?? acessosPadrao(quem.papel))[recurso] ?? 'nenhum';
}

/** true se o perfil vê o recurso (ou edita, quando editar = true). */
export function pode(quem: QuemAcessa, recurso: string, editar = false): boolean {
  const nivel = nivelDe(quem, recurso);
  return editar ? nivel === 'editar' : nivel !== 'nenhum';
}

/** Níveis que a diretoria pode escolher para o recurso (os "só ver" não oferecem editar). */
export function niveisDe(recurso: Recurso, papel: Papel = 'diretoria'): readonly Nivel[] {
  if (!recursoPermitido(recurso.id, papel)) return ['nenhum'];
  return recurso.soVer ? ['nenhum', 'ver'] : NIVEIS;
}

/** Cria lead quem edita o funil, menos o projetista: ele só vê os negócios que a gerente de projetos passa para ele. */
export function criaLead(quem: QuemAcessa): boolean {
  return quem.papel !== 'projetista' && pode(quem, 'funil', true);
}
