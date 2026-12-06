/**
 * DMC:    FTT-30-40-40-400A
 * Título: Comercial › Clientes › Formulário do cadastro do cliente
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { Botao, Campo, CampoDocumento } from '@/components/ui';
import { irAoPrimeiroErro, textoDoCampo } from '@/lib/formulario';
import { salvarCliente } from '../../00-base/acoes-cadastro';
import { ROTULO_ORIGEM, type Cliente, type EnderecoPartes, type Origem, type TipoPessoa } from '../../00-base/schemas';
import { comEndereco, ENDERECO_VAZIO, partesValidas, validarEndereco, type ErroEndereco } from '../endereco';
import { mascararTelefone, validarCliente, type ErrosCliente } from '../logic';
import { CamposEndereco } from './CamposEndereco';

const ORIGENS = Object.keys(ROTULO_ORIGEM).filter((o): o is Origem => o in ROTULO_ORIGEM);

function lerFormulario(f: FormData, base: Cliente, tipoPessoa: TipoPessoa): Cliente {
  return {
    ...base, tipoPessoa, nome: textoDoCampo(f, 'nome'), documento: textoDoCampo(f, 'documento'), telefone: textoDoCampo(f, 'telefone'),
    email: textoDoCampo(f, 'email'), origem: ORIGENS.find((o) => o === textoDoCampo(f, 'origem')) ?? base.origem,
  };
}

/** Endereços em partes, com o texto de hoje à mostra quando o cadastro ainda não foi separado. */
export function useEnderecos(cliente: Pick<Cliente, 'endereco' | 'enderecoObra' | 'enderecoPartes' | 'enderecoObraPartes'>) {
  const iniciais = {
    residencial: partesValidas(cliente.endereco, cliente.enderecoPartes),
    obra: partesValidas(cliente.enderecoObra, cliente.enderecoObraPartes),
  };
  const [residencial, setResidencial] = useState<EnderecoPartes>(iniciais.residencial ?? ENDERECO_VAZIO);
  const [obra, setObra] = useState<EnderecoPartes>(iniciais.obra ?? ENDERECO_VAZIO);
  const [mesmo, setMesmo] = useState(cliente.endereco === cliente.enderecoObra);
  const [erros, setErros] = useState<{ readonly residencial: ErroEndereco; readonly obra: ErroEndereco }>({ residencial: {}, obra: {} });
  /** Confere os dois; devolve se pode gravar. */
  const validar = (): boolean => {
    const e = { residencial: validarEndereco(residencial), obra: mesmo ? {} : validarEndereco(obra) };
    setErros(e);
    return Object.keys(e.residencial).length === 0 && Object.keys(e.obra).length === 0;
  };
  return {
    residencial, setResidencial, obra, setObra, mesmo, setMesmo, erros, validar,
    antigo: { residencial: iniciais.residencial ? '' : cliente.endereco, obra: iniciais.obra ? '' : cliente.enderecoObra },
    aplicar: (c: Cliente): Cliente => comEndereco(c, residencial, obra, mesmo),
  };
}

export type Enderecos = ReturnType<typeof useEnderecos>;

/** Residencial (ou sede) e obra, com a caixa "a obra é no mesmo endereço". */
export function BlocoEnderecos({ e, pf }: { readonly e: Enderecos; readonly pf: boolean }) {
  return (
    <>
      <CamposEndereco titulo={pf ? 'Endereço residencial' : 'Endereço da sede'} valor={e.residencial} aoMudar={e.setResidencial} erros={e.erros.residencial} textoAntigo={e.antigo.residencial} />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={e.mesmo} onChange={() => e.setMesmo(!e.mesmo)} className="h-4 w-4 accent-primaria" /> A obra é no mesmo endereço</label>
      {e.mesmo ? null : <CamposEndereco titulo="Endereço da obra (entrega e montagem)" valor={e.obra} aoMudar={e.setObra} erros={e.erros.obra} textoAntigo={e.antigo.obra} />}
    </>
  );
}

export function FormCliente({ cliente, autor, aoTerminar }: { readonly cliente: Cliente; readonly autor: string; readonly aoTerminar: () => void }) {
  const [tipoPessoa, setTipoPessoa] = useState<TipoPessoa>(cliente.tipoPessoa);
  const enderecos = useEnderecos(cliente);
  const [erros, setErros] = useState<ErrosCliente>({});
  const [telefone, setTelefone] = useState(cliente.telefone);
  const pf = tipoPessoa === 'pf';
  // Trocar pessoa física ↔ empresa limpa o documento: CPF não serve de CNPJ.
  const limpar = (campo: keyof ErrosCliente) => { if (erros[campo]) setErros((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== campo))); };
  const trocarTipo = (t: TipoPessoa) => { if (t !== tipoPessoa) { setTipoPessoa(t); limpar('documento'); } };

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novo = enderecos.aplicar(lerFormulario(new FormData(e.currentTarget), cliente, tipoPessoa));
    const v = validarCliente(novo);
    setErros(v);
    const enderecoOk = enderecos.validar();
    if (Object.keys(v).length > 0 || !enderecoOk) { irAoPrimeiroErro(e.currentTarget); return; }
    salvarCliente(novo, autor);
    aoTerminar();
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-3" noValidate>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo de cliente">
        {(['pf', 'pj'] as const).map((t) => (
          <button key={t} type="button" role="radio" aria-checked={tipoPessoa === t} onClick={() => trocarTipo(t)}
            className={`h-9 rounded-lg border text-sm font-medium ${tipoPessoa === t ? 'border-primaria bg-primaria-suave text-primaria-escura' : 'border-borda'}`}>
            {t === 'pf' ? 'Pessoa física' : 'Empresa'}
          </button>
        ))}
      </div>
      <Campo rotulo={pf ? 'Nome completo' : 'Razão social'} name="nome" defaultValue={cliente.nome} erro={erros.nome} onChange={() => limpar('nome')} />
      <CampoDocumento key={tipoPessoa} tipo={tipoPessoa} rotulo={pf ? 'CPF' : 'CNPJ'} name="documento"
        inicial={tipoPessoa === cliente.tipoPessoa ? cliente.documento : ''} erro={erros.documento} aoMudar={() => limpar('documento')} />
      <Campo rotulo="Telefone / WhatsApp" name="telefone" inputMode="tel" placeholder="(67) 99999-9999" value={telefone} erro={erros.telefone}
        onChange={(e) => { limpar('telefone'); setTelefone(mascararTelefone(e.currentTarget.value)); }} />
      <Campo rotulo="E-mail" name="email" type="email" defaultValue={cliente.email} erro={erros.email} onChange={() => limpar('email')} />
      <BlocoEnderecos e={enderecos} pf={pf} />
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Como chegou
        <select name="origem" defaultValue={cliente.origem} className="h-11 clay-campo rounded-xl px-3 font-normal">
          {ORIGENS.map((o) => <option key={o} value={o}>{ROTULO_ORIGEM[o]}</option>)}
        </select>
      </label>
      <div className="flex gap-2">
        <Botao type="submit">Salvar</Botao>
        <Botao type="button" variante="secundario" onClick={aoTerminar}>Cancelar</Botao>
      </div>
    </form>
  );
}
