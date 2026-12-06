/**
 * DMC:    FTT-30-00-10-360A
 * Título: Comercial › Base › Ações do pagamento fora do padrão (pedir e decidir a aprovação)
 * BREX:   FTT-00-00-00-022A
 *
 * Na tela a mudança é imediata; no banco, o pedido e a decisão vão pelas funções
 * pedir_excecao_pagamento e decidir_excecao_pagamento, que conferem quem pode e escrevem o histórico.
 */
import type { CondicaoPedida } from '../30-negociacao/excecao';
import { alterarNegocio, auditar, nomeDoNegocio, novaAtividade } from './store';

/** Começo do texto do histórico que o banco escreve (a gravação não repete esses registros). */
export const PREFIXO_EXCECAO = 'Pagamento fora do padrão';

export function pedirExcecao(id: string, pedido: CondicaoPedida, motivos: readonly string[], autor: string): void {
  const texto = `${PREFIXO_EXCECAO}: pedido de aprovação (${motivos.join('; ')}).`;
  alterarNegocio(id, (n) => ({
    ...n,
    pagamento: { ...n.pagamento, excecao: { situacao: 'pendente', pedidoPor: autor, ...pedido } },
    atividades: [novaAtividade(texto, autor), ...n.atividades],
  }));
  auditar(autor, 'Pedido de exceção no pagamento', `${nomeDoNegocio(id)}: ${motivos.join('; ')}.`);
}

export function decidirExcecao(id: string, aprovar: boolean, autor: string, motivo = ''): void {
  const texto = aprovar ? `${PREFIXO_EXCECAO}: aprovado.` : `${PREFIXO_EXCECAO}: recusado (${motivo}).`;
  alterarNegocio(id, (n) => {
    const ex = n.pagamento.excecao;
    if (ex?.situacao !== 'pendente') return n;
    const decidido = { ...ex, situacao: aprovar ? 'aprovada' as const : 'recusada' as const, decididoPor: autor, ...(aprovar ? {} : { motivo }) };
    return { ...n, pagamento: { ...n.pagamento, excecao: decidido }, atividades: [novaAtividade(texto, autor), ...n.atividades] };
  });
  auditar(autor, aprovar ? 'Exceção no pagamento aprovada' : 'Exceção no pagamento recusada', nomeDoNegocio(id));
}
