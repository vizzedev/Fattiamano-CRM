/**
 * DMC:    FTT-30-10-55-400A
 * Título: Comercial › Funil › Registrar contato, qualificar, classificar, pedir ajustes e avisar status que ainda não pode
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Botao, Campo } from '@/components/ui';
import { textoDoCampo } from '@/lib/formulario';
import { mascararMoeda } from '@/lib/mascaras';
import { useMascara } from '@/lib/useMascara';
import { classificarVisita, irPara, mudarStatusManual, pedirAjustes, type Classificacao } from '../../00-base/acoes-agenda';
import type { Negocio } from '../../00-base/schemas';
import { Dialogo } from './Dialogo';

interface Props {
  readonly negocio: Negocio;
  readonly autor: string;
  readonly aoFechar: () => void;
}

/** Status que ainda não pode ser marcado: explica e oferece o caminho certo. */
export function DialogoImpedido({ texto, saida, aoFechar }: { readonly texto: string; readonly saida?: { readonly rotulo: string; readonly fazer: () => void } | undefined; readonly aoFechar: () => void }) {
  return (
    <Dialogo titulo="Ainda não dá para marcar" aoFechar={aoFechar}>
      <p className="text-sm text-texto-suave">{texto}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Botao type="button" variante="secundario" onClick={aoFechar}>Entendi</Botao>
        {saida ? <Botao type="button" onClick={saida.fazer}>{saida.rotulo}</Botao> : null}
      </div>
    </Dialogo>
  );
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
  const [erro, setErro] = useState('');
  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nota = textoDoCampo(new FormData(e.currentTarget), 'nota');
    if (nota.length < 3) { setErro('Conte em poucas palavras como foi o contato.'); return; }
    mudarStatusManual(negocio.id, 'em_contato', autor, nota);
    aoFechar();
  }
  return (
    <Dialogo titulo="Registrar contato" aoFechar={aoFechar}>
      <form onSubmit={salvar} noValidate className="flex flex-col gap-3">
        <Campo rotulo="Como foi o contato?" name="nota" erro={erro || undefined} onChange={() => setErro('')} placeholder="Ex.: falei pelo WhatsApp, quer cozinha e lavanderia" />
        <Rodape aoFechar={aoFechar} rotulo="Registrar" />
      </form>
    </Dialogo>
  );
}

type ErrosQualificar = Partial<Record<'imovel' | 'ambientes' | 'investimento', string>>;

function validarQualificar(f: FormData): ErrosQualificar {
  const erros: ErrosQualificar = {};
  if (textoDoCampo(f, 'imovel').length < 3) erros.imovel = 'Diga o tipo de imóvel e a situação da obra.';
  if (textoDoCampo(f, 'ambientes').length < 3) erros.ambientes = 'Diga quais ambientes interessam.';
  const inv = textoDoCampo(f, 'investimento');
  if (inv !== '' && !/\d/.test(inv)) erros.investimento = 'Use um valor, ex.: 80.000.';
  return erros;
}

export function DialogoQualificar({ negocio, autor, aoFechar }: Props) {
  const [erros, setErros] = useState<ErrosQualificar>({});
  const { valor: investimento, registrar, onChange } = useMascara(mascararMoeda);
  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = validarQualificar(f);
    setErros(v);
    if (Object.keys(v).length > 0) return;
    const nota = `Imóvel: ${textoDoCampo(f, 'imovel')}. Ambientes: ${textoDoCampo(f, 'ambientes')}.${investimento ? ` Investimento: R$ ${investimento}.` : ''}`;
    mudarStatusManual(negocio.id, 'qualificado', autor, nota);
    aoFechar();
  }
  return (
    <Dialogo titulo="Qualificar o lead" aoFechar={aoFechar}>
      <form onSubmit={salvar} noValidate className="flex flex-col gap-3">
        <Campo rotulo="Tipo de imóvel e situação da obra" name="imovel" erro={erros.imovel} placeholder="Ex.: apartamento na planta, entrega em março" />
        <Campo rotulo="Ambientes de interesse" name="ambientes" erro={erros.ambientes} placeholder="Ex.: cozinha, 2 quartos" />
        <Campo rotulo="Investimento previsto em R$ (opcional)" name="investimento" inputMode="decimal" erro={erros.investimento} placeholder="Ex.: 80.000"
          ref={registrar} value={investimento} onChange={onChange} />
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

function PedirAjustes({ negocio, autor, aoFechar }: Props) {
  const [erro, setErro] = useState('');
  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const quais = textoDoCampo(new FormData(e.currentTarget), 'quais');
    if (quais.length < 5) { setErro('Descreva os ajustes para a projetista.'); return; }
    pedirAjustes(negocio.id, quais, autor);
    aoFechar();
  }
  return (
    <form onSubmit={salvar} noValidate className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Quais ajustes o cliente pediu?
        <textarea name="quais" rows={4} onChange={() => setErro('')} placeholder="Ex.: trocar a cor da cozinha para carvalho; tirar a ilha; aumentar o roupeiro do casal" className="clay-campo rounded-2xl p-3 text-sm font-normal" />
      </label>
      {erro ? <p role="alert" className="text-xs text-erro">{erro}</p> : <p className="text-xs text-texto-suave">Vai para o histórico e para a projetista, com prazo para a nova versão.</p>}
      <Rodape aoFechar={aoFechar} rotulo="Enviar para ajustes" />
    </form>
  );
}

export function DialogoDepoisApresentacao({ negocio, autor, aoFechar }: Props) {
  const navegar = useNavigate();
  const [ajustes, setAjustes] = useState(false);
  const negociar = () => { irPara(negocio.id, 'negociacao', autor); aoFechar(); void navegar(`/comercial/negocios/${negocio.id}/proposta`); };
  return (
    <Dialogo titulo={ajustes ? 'Ajustes pedidos' : 'Depois da apresentação'} aoFechar={aoFechar}>
      {ajustes ? <PedirAjustes negocio={negocio} autor={autor} aoFechar={aoFechar} /> : (
        <div className="flex flex-col gap-2">
          <button type="button" onClick={negociar} className="rounded-2xl border border-borda/70 p-3 text-left hover:border-primaria hover:bg-primaria-suave">
            <span className="block text-sm font-semibold">Seguir para a negociação</span>
            <span className="block text-xs text-texto-suave">Abre a mesa com desconto, entrada e parcelas.</span>
          </button>
          <button type="button" onClick={() => setAjustes(true)} className="rounded-2xl border border-borda/70 p-3 text-left hover:border-primaria hover:bg-primaria-suave">
            <span className="block text-sm font-semibold">Cliente pediu ajustes</span>
            <span className="block text-xs text-texto-suave">Você descreve o que mudar e volta para a projetista fazer uma nova versão.</span>
          </button>
        </div>
      )}
    </Dialogo>
  );
}
