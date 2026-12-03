/**
 * DMC:    FTT-30-40-40-400A
 * Título: Comercial › Clientes › Formulário do cadastro do cliente
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { Botao, Campo } from '@/components/ui';
import { textoDoCampo } from '@/lib/formulario';
import { salvarCliente } from '../../00-base/acoes-cadastro';
import { ROTULO_ORIGEM, type Cliente, type Origem, type TipoPessoa } from '../../00-base/schemas';
import { mascararTelefone, validarCliente, type ErrosCliente } from '../logic';

const ORIGENS = Object.keys(ROTULO_ORIGEM).filter((o): o is Origem => o in ROTULO_ORIGEM);

function lerFormulario(f: FormData, base: Cliente, tipoPessoa: TipoPessoa, mesmoEndereco: boolean): Cliente {
  const endereco = textoDoCampo(f, 'endereco');
  return {
    ...base, tipoPessoa, nome: textoDoCampo(f, 'nome'), documento: textoDoCampo(f, 'documento'), telefone: textoDoCampo(f, 'telefone'),
    email: textoDoCampo(f, 'email'), endereco, enderecoObra: mesmoEndereco ? endereco : textoDoCampo(f, 'enderecoObra'),
    origem: ORIGENS.find((o) => o === textoDoCampo(f, 'origem')) ?? base.origem,
  };
}

/** Endereço em duas linhas: rua, número, bairro, cidade e CEP cabem sem cortar. */
function CampoEndereco({ rotulo, name, defaultValue }: { readonly rotulo: string; readonly name: string; readonly defaultValue: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {rotulo}
      <textarea name={name} defaultValue={defaultValue} rows={2} placeholder="Rua, número, complemento, bairro, cidade/UF, CEP" className="clay-campo resize-y rounded-2xl px-4 py-2.5 text-sm font-normal" />
    </label>
  );
}

export function FormCliente({ cliente, autor, aoTerminar }: { readonly cliente: Cliente; readonly autor: string; readonly aoTerminar: () => void }) {
  const [tipoPessoa, setTipoPessoa] = useState<TipoPessoa>(cliente.tipoPessoa);
  const [mesmo, setMesmo] = useState(cliente.endereco !== '' && cliente.endereco === cliente.enderecoObra);
  const [erros, setErros] = useState<ErrosCliente>({});
  const [telefone, setTelefone] = useState(cliente.telefone);
  const pf = tipoPessoa === 'pf';
  // Trocar pessoa física ↔ empresa limpa o documento: CPF não serve de CNPJ.
  const limpar = (campo: keyof ErrosCliente) => { if (erros[campo]) setErros((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== campo))); };
  const trocarTipo = (t: TipoPessoa) => { if (t !== tipoPessoa) { setTipoPessoa(t); limpar('documento'); } };

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novo = lerFormulario(new FormData(e.currentTarget), cliente, tipoPessoa, mesmo);
    const v = validarCliente(novo);
    setErros(v);
    if (Object.keys(v).length > 0) return;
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
      <Campo key={tipoPessoa} rotulo={pf ? 'CPF' : 'CNPJ'} name="documento" inputMode="numeric" placeholder={pf ? '000.000.000-00' : '00.000.000/0000-00'}
        defaultValue={tipoPessoa === cliente.tipoPessoa ? cliente.documento : ''} erro={erros.documento} onChange={() => limpar('documento')} />
      <Campo rotulo="Telefone / WhatsApp" name="telefone" inputMode="tel" placeholder="(67) 99999-9999" value={telefone} erro={erros.telefone}
        onChange={(e) => { limpar('telefone'); setTelefone(mascararTelefone(e.currentTarget.value)); }} />
      <Campo rotulo="E-mail" name="email" type="email" defaultValue={cliente.email} erro={erros.email} onChange={() => limpar('email')} />
      <CampoEndereco rotulo={pf ? 'Endereço residencial completo' : 'Endereço da sede'} name="endereco" defaultValue={cliente.endereco} />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={mesmo} onChange={() => setMesmo(!mesmo)} className="h-4 w-4 accent-primaria" /> A obra é no mesmo endereço</label>
      {mesmo ? null : <CampoEndereco rotulo="Endereço da obra (entrega e montagem)" name="enderecoObra" defaultValue={cliente.enderecoObra} />}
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
