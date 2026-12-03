/**
 * DMC:    FTT-30-10-55-400A
 * Título: Comercial › Funil › Registrar contato, qualificar e classificar
 * BREX:   FTT-00-00-00-022A
 */
import type { FormEvent } from 'react';
import { Botao, Campo } from '@/components/ui';
import { textoDoCampo } from '@/lib/formulario';
import { classificarVisita, irPara, mudarStatusManual, type Classificacao } from '../../00-base/acoes-agenda';
import type { Negocio } from '../../00-base/schemas';
import { Dialogo } from './Dialogo';

interface Props {
  readonly negocio: Negocio;
  readonly autor: string;
  readonly aoFechar: () => void;
}

function Rodape({ aoFechar, rotulo }: { readonly aoFechar: () => void; readonly rotulo: string }) {
  return (
    <div className="flex justify-end gap-2">
      <Botao type="button" variante="secundario" onClick={aoFechar}>Cancelar</Botao>
      <Botao type="submit">{rotulo}</Botao>
    </div>
  );
}

export function DialogoContato({ negocio, autor, aoFechar }: Props) {
  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    mudarStatusManual(negocio.id, 'em_contato', autor, textoDoCampo(new FormData(e.currentTarget), 'nota'));
    aoFechar();
  }
  return (
    <Dialogo titulo="Registrar contato" aoFechar={aoFechar}>
      <form onSubmit={salvar} className="flex flex-col gap-3">
        <Campo rotulo="Como foi o contato?" name="nota" required placeholder="Ex.: falei pelo WhatsApp, quer cozinha e lavanderia" />
        <Rodape aoFechar={aoFechar} rotulo="Registrar" />
      </form>
    </Dialogo>
  );
}

export function DialogoQualificar({ negocio, autor, aoFechar }: Props) {
  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const nota = `Imóvel: ${textoDoCampo(f, 'imovel')}. Ambientes: ${textoDoCampo(f, 'ambientes')}. Investimento: ${textoDoCampo(f, 'investimento')}.`;
    mudarStatusManual(negocio.id, 'qualificado', autor, nota);
    aoFechar();
  }
  return (
    <Dialogo titulo="Qualificar o lead" aoFechar={aoFechar}>
      <form onSubmit={salvar} className="flex flex-col gap-3">
        <Campo rotulo="Tipo de imóvel e situação da obra" name="imovel" required placeholder="Ex.: apartamento na planta, entrega em março" />
        <Campo rotulo="Ambientes de interesse" name="ambientes" required placeholder="Ex.: cozinha, 2 quartos" />
        <Campo rotulo="Investimento previsto" name="investimento" placeholder="Ex.: R$ 80 mil" />
        <Rodape aoFechar={aoFechar} rotulo="Qualificar" />
      </form>
    </Dialogo>
  );
}

const OPCOES: readonly { valor: Classificacao; rotulo: string; explica: string }[] = [
  { valor: 'avancar', rotulo: 'Quer seguir', explica: 'Vai para o briefing (planejados) ou para a proposta (soltos).' },
  { valor: 'nutricao', rotulo: 'Nutrição', explica: 'Ainda não é a hora. Volta para o funil em 30 dias.' },
  { valor: 'sem_potencial', rotulo: 'Sem potencial', explica: 'Sai do funil, mas o cadastro e o histórico ficam.' },
];

export function DialogoClassificar({ negocio, autor, aoFechar }: Props) {
  return (
    <Dialogo titulo="Como foi a visita?" aoFechar={aoFechar}>
      <div className="flex flex-col gap-2">
        {OPCOES.map((o) => (
          <button key={o.valor} type="button" onClick={() => { classificarVisita(negocio.id, o.valor, autor); aoFechar(); }} className="rounded-2xl border border-borda/70 p-3 text-left hover:border-primaria hover:bg-primaria-suave">
            <span className="block text-sm font-semibold">{o.rotulo}</span>
            <span className="block text-xs text-texto-suave">{o.explica}</span>
          </button>
        ))}
      </div>
    </Dialogo>
  );
}

export function DialogoDepoisApresentacao({ negocio, autor, aoFechar }: Props) {
  const escolher = (etapa: 'ajustes' | 'negociacao') => { irPara(negocio.id, etapa, autor); aoFechar(); };
  return (
    <Dialogo titulo="Depois da apresentação" aoFechar={aoFechar}>
      <div className="flex flex-col gap-2">
        <button type="button" onClick={() => escolher('negociacao')} className="rounded-2xl border border-borda/70 p-3 text-left hover:border-primaria hover:bg-primaria-suave">
          <span className="block text-sm font-semibold">Seguir para a negociação</span>
          <span className="block text-xs text-texto-suave">Abre a mesa com desconto, entrada e parcelas.</span>
        </button>
        <button type="button" onClick={() => escolher('ajustes')} className="rounded-2xl border border-borda/70 p-3 text-left hover:border-primaria hover:bg-primaria-suave">
          <span className="block text-sm font-semibold">Cliente pediu ajustes</span>
          <span className="block text-xs text-texto-suave">Volta para a projetista fazer uma nova versão.</span>
        </button>
      </div>
    </Dialogo>
  );
}
