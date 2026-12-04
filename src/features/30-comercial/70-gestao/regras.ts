/**
 * DMC:    FTT-30-70-95-200A
 * Título: Comercial › Gestão › Catálogo das regras e automações que o sistema aplica, e matriz de permissões
 * BREX:   FTT-00-00-00-022A
 *
 * Só entra aqui regra que já está no código. Os prazos vêm das mesmas constantes que o sistema usa,
 * para o catálogo não ficar diferente do comportamento real.
 */
import { areasDoPapel, papelAprovaDesconto, ROTULO_PAPEL, type Area, type Papel } from '@/features/10-acesso';
import { DIAS_NUTRICAO, DIAS_PRAZO_PROJETO } from '../00-base/acoes-agenda';
import { DIAS_ALERTA_PARADO } from '../00-base/logic';

export type GrupoRegra = 'Funil' | 'Agenda' | 'Negociação' | 'Contrato' | 'Alertas';

export interface Regra {
  readonly grupo: GrupoRegra;
  readonly quando: string;
  readonly entao: string;
  readonly garantidoNoBanco: boolean; // o banco recusa quem tentar burlar
}

export const REGRAS: readonly Regra[] = [
  { grupo: 'Funil', quando: 'Negócio de móveis soltos', entao: 'Pula briefing, projeto, apresentação e ajustes.', garantidoNoBanco: true },
  { grupo: 'Funil', quando: 'Alguém tenta mover o card para Contrato', entao: 'Só vai quando o contrato é emitido na mesa de negociação.', garantidoNoBanco: true },
  { grupo: 'Funil', quando: 'Card entra em Nutrição', entao: `Data de retomada em ${DIAS_NUTRICAO} dias.`, garantidoNoBanco: false },
  { grupo: 'Funil', quando: 'Card troca de etapa', entao: 'A data de entrada na etapa é renovada e o histórico registra a mudança.', garantidoNoBanco: true },
  { grupo: 'Agenda', quando: 'Visita realizada', entao: 'Pede a classificação: segue (briefing, ou proposta nos soltos), nutrição ou sem potencial (perdido).', garantidoNoBanco: false },
  { grupo: 'Agenda', quando: 'Briefing agendado e o negócio ainda sem projetista', entao: 'Quem conduz o briefing vira a projetista do negócio.', garantidoNoBanco: false },
  { grupo: 'Agenda', quando: 'Briefing realizado', entao: `Vai para Projeto, com prazo de ${DIAS_PRAZO_PROJETO} dias.`, garantidoNoBanco: false },
  { grupo: 'Agenda', quando: 'Agendamento criado, remarcado ou com status novo', entao: 'Entra no histórico do negócio, com link para o Google Agenda.', garantidoNoBanco: true },
  { grupo: 'Negociação', quando: 'Desconto acima da alçada de quem negocia', entao: 'Pede aprovação: até 5% vendedor(a), até 15% gerente, acima disso diretoria.', garantidoNoBanco: true },
  { grupo: 'Negociação', quando: 'Desconto aumenta depois de aprovado', entao: 'A aprovação cai e precisa ser pedida de novo.', garantidoNoBanco: true },
  { grupo: 'Negociação', quando: 'Nova versão do projeto importada do PROMOB', entao: 'Vira R+1 e a aprovação de desconto cai.', garantidoNoBanco: false },
  { grupo: 'Negociação', quando: 'Saldo no cartão', entao: 'Taxa da operadora de 1x a 12x, pela faixa de volume mensal da loja.', garantidoNoBanco: false },
  { grupo: 'Contrato', quando: 'Emitir contrato', entao: 'Exige ambientes, desconto liberado e cadastro completo; numera NNNNN/AAAA e leva o card para Contrato.', garantidoNoBanco: true },
  { grupo: 'Contrato', quando: 'Marcar assinatura', entao: 'Só depois do contrato emitido.', garantidoNoBanco: true },
  { grupo: 'Alertas', quando: `Card parado há ${DIAS_ALERTA_PARADO} dias na mesma etapa`, entao: 'Alerta de parado no card e na fila do dia.', garantidoNoBanco: false },
  { grupo: 'Alertas', quando: 'Projeto passou do prazo', entao: 'Alerta de projeto atrasado.', garantidoNoBanco: false },
  { grupo: 'Alertas', quando: 'Horário do agendamento passou sem marcar o resultado', entao: 'Alerta para marcar realizado, não compareceu ou remarcar.', garantidoNoBanco: false },
  { grupo: 'Alertas', quando: 'Card bloqueado (motivo, previsão e próxima ação)', entao: 'Suspende o alerta de parado até a previsão; depois dela, alerta de bloqueio vencido.', garantidoNoBanco: false },
];

export type VisaoNegocios = 'todos' | 'os seus' | 'nenhum';

export interface LinhaPermissao {
  readonly papel: Papel;
  readonly rotulo: string;
  readonly areas: readonly Area[];
  readonly negocios: VisaoNegocios;
  readonly aprovaAtePct: number | null; // maior desconto que o papel libera sozinho
  readonly gestao: boolean; // comissões, aprovações e auditoria
  readonly parametros: boolean;
}

const VE_TODOS: ReadonlySet<Papel> = new Set(['diretoria', 'gerente_comercial', 'projetista', 'gerente_projetos', 'supervisao_tecnica']);
const GESTAO: ReadonlySet<Papel> = new Set(['diretoria', 'gerente_comercial']);
const DEGRAUS_ALCADA = [100, 15, 5] as const;

function visaoDe(papel: Papel): VisaoNegocios {
  if (VE_TODOS.has(papel)) return 'todos';
  return papel === 'vendedor' ? 'os seus' : 'nenhum';
}

/** Mesma regra das políticas do banco (ve_negocio, gestao_comercial, config_diretoria). */
export function linhaDePermissao(papel: Papel): LinhaPermissao {
  return {
    papel,
    rotulo: ROTULO_PAPEL[papel],
    areas: areasDoPapel(papel),
    negocios: visaoDe(papel),
    aprovaAtePct: DEGRAUS_ALCADA.find((pct) => papelAprovaDesconto(papel, pct)) ?? null,
    gestao: GESTAO.has(papel),
    parametros: papel === 'diretoria',
  };
}
