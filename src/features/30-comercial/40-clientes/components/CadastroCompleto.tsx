/**
 * DMC:    FTT-30-40-20-420A
 * Título: Comercial › Clientes › Cadastro completo opcional e observação, dentro do novo lead
 * BREX:   FTT-00-00-00-022A
 *
 * O lead continua rápido (nome e telefone bastam). Quem já tem os dados abre "Completar cadastro
 * agora" e preenche o mesmo que a ficha pede para o contrato: CPF/CNPJ, e-mail e endereços.
 */
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Campo, CampoDocumento } from '@/components/ui';
import { MAX_OBSERVACAO_LEAD } from '../../00-base/acoes-negocio';
import type { Cliente, TipoPessoa } from '../../00-base/schemas';
import { validarCliente, type ErrosCliente } from '../logic';
import { BlocoEnderecos, useEnderecos, type Enderecos } from './FormCliente';

const SEM_ENDERECO = { endereco: '', enderecoObra: '' } as const;

/** Tira o erro de um campo (com exactOptionalPropertyTypes não dá para pôr undefined). */
const sem = (e: ErrosCliente, campo: keyof ErrosCliente): ErrosCliente => Object.fromEntries(Object.entries(e).filter(([k]) => k !== campo));

type Cadastro = Partial<Omit<Cliente, 'id' | 'nome' | 'telefone' | 'origem'>>;

/** Estado do cadastro completo: o que vai para o cliente novo e a conferência antes de gravar. */
export function useCadastroCompleto() {
  const [aberto, setAberto] = useState(false);
  const [tipoPessoa, setTipoPessoa] = useState<TipoPessoa>('pf');
  const [documento, setDocumento] = useState('');
  const [email, setEmail] = useState('');
  const [erros, setErros] = useState<ErrosCliente>({});
  const enderecos = useEnderecos(SEM_ENDERECO);
  const base = (): Cliente => ({ id: '', nome: 'Lead', telefone: '', origem: 'loja', tipoPessoa, documento, email: email.trim(), ...SEM_ENDERECO });
  return {
    aberto, setAberto, tipoPessoa, setTipoPessoa, setDocumento, email, setEmail, erros, setErros, enderecos,
    preenchido: documento !== '' || email !== '',
    /** Confere CPF/CNPJ, e-mail e endereços; devolve se pode gravar (fechado, sempre pode). */
    validar: (): boolean => {
      if (!aberto) return true;
      const e = validarCliente({ ...base(), telefone: '67999999999', nome: 'Lead' });
      setErros(e);
      const enderecoOk = enderecos.validar();
      return Object.keys(e).length === 0 && enderecoOk;
    },
    /** O que entra no cliente novo; fechado, nada. */
    montar: (): Cadastro | undefined => {
      if (!aberto) return undefined;
      const { tipoPessoa: tp, documento: doc, email: em, endereco, enderecoObra, enderecoPartes, enderecoObraPartes } = enderecos.aplicar(base());
      return { tipoPessoa: tp, documento: doc, email: em, endereco, enderecoObra, enderecoPartes, enderecoObraPartes };
    },
  };
}

export type EstadoCadastro = ReturnType<typeof useCadastroCompleto>;

function TipoDePessoa({ c }: { readonly c: EstadoCadastro }) {
  return (
    <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo de cliente">
      {(['pf', 'pj'] as const).map((t) => (
        <button key={t} type="button" role="radio" aria-checked={c.tipoPessoa === t}
          onClick={() => { if (t !== c.tipoPessoa) { c.setTipoPessoa(t); c.setDocumento(''); c.setErros(sem(c.erros, 'documento')); } }}
          className={`h-9 rounded-lg border text-sm font-medium ${c.tipoPessoa === t ? 'border-primaria bg-primaria-suave text-primaria-escura' : 'border-borda'}`}>
          {t === 'pf' ? 'Pessoa física' : 'Empresa'}
        </button>
      ))}
    </div>
  );
}

function Campos({ c, enderecos }: { readonly c: EstadoCadastro; readonly enderecos: Enderecos }) {
  const pf = c.tipoPessoa === 'pf';
  return (
    <div id="cadastro-completo" className="flex flex-col gap-3">
      <TipoDePessoa c={c} />
      <CampoDocumento key={c.tipoPessoa} tipo={c.tipoPessoa} rotulo={pf ? 'CPF' : 'CNPJ'} name="documento" erro={c.erros.documento}
        aoMudar={(t) => { c.setDocumento(t); c.setErros(sem(c.erros, 'documento')); }} />
      <Campo rotulo="E-mail" name="email" type="email" autoComplete="off" value={c.email} erro={c.erros.email}
        onChange={(e) => { c.setEmail(e.currentTarget.value); c.setErros(sem(c.erros, 'email')); }} />
      <BlocoEnderecos e={enderecos} pf={pf} />
    </div>
  );
}

/** Botão que abre o resto do cadastro; aberto, mostra os campos da ficha. */
export function CadastroCompleto({ c }: { readonly c: EstadoCadastro }) {
  return (
    <section className="flex flex-col gap-3">
      <button type="button" aria-expanded={c.aberto} aria-controls="cadastro-completo" onClick={() => c.setAberto(!c.aberto)}
        className="flex items-center justify-between gap-2 rounded-2xl border border-dashed border-borda px-4 py-2.5 text-left text-sm font-medium hover:border-petroleo hover:text-petroleo">
        <span>Completar cadastro agora <span className="font-normal text-texto-suave">(opcional: CPF, e-mail e endereços)</span></span>
        <ChevronDown size={16} aria-hidden className={`shrink-0 transition-transform ${c.aberto ? 'rotate-180' : ''}`} />
      </button>
      {c.aberto ? <Campos c={c} enderecos={c.enderecos} /> : null}
    </section>
  );
}

/** Observação livre do lead (ex.: quem indicou); vai para o histórico do negócio. */
export function ObservacaoLead({ valor, aoMudar }: { readonly valor: string; readonly aoMudar: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      <span>Observação <span className="font-normal text-texto-suave">(opcional)</span></span>
      <textarea value={valor} maxLength={MAX_OBSERVACAO_LEAD} rows={2} onChange={(e) => aoMudar(e.currentTarget.value)}
        placeholder="Ex.: indicado pela Maria, do condomínio Damha; prefere contato à tarde"
        className="clay-campo resize-y rounded-2xl px-4 py-2.5 text-sm font-normal placeholder:text-texto-suave/70" />
      <span className="text-xs font-normal text-texto-suave">Fica no histórico do negócio, para todo mundo que atender ver.</span>
    </label>
  );
}
