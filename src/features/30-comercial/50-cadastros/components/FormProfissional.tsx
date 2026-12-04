/**
 * DMC:    FTT-30-50-10-400A
 * Título: Comercial › Cadastros › Formulário de profissional
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { Botao, Campo } from '@/components/ui';
import { textoDoCampo } from '@/lib/formulario';
import { salvarProfissional } from '../../00-base/acoes-cadastro';
import { mascararTelefone, validarProfissional, type ErrosProfissional } from '../../40-clientes/logic';
import { ROTULO_PROFISSIONAL, type Profissional, type TipoProfissional } from '../../00-base/schemas';

const TIPOS = Object.keys(ROTULO_PROFISSIONAL).filter((t): t is TipoProfissional => t in ROTULO_PROFISSIONAL);
const COM_PERCENTUAL: ReadonlySet<TipoProfissional> = new Set<TipoProfissional>(['arquiteto', 'indicador']);
/** Cadastro novo só de arquiteto ou indicador: vendedor e projetista nascem do login. */
const TIPOS_NOVOS = TIPOS.filter((t) => COM_PERCENTUAL.has(t));

interface Props {
  readonly inicial?: Profissional | undefined;
  readonly tipoInicial: TipoProfissional;
  readonly autor: string;
  readonly aoTerminar: () => void;
}

function percentual(texto: string): number | undefined {
  const n = Number(texto.replace(',', '.'));
  return texto === '' || !Number.isFinite(n) ? undefined : n;
}

function lerProfissional(f: FormData, tipo: TipoProfissional, inicial: Profissional | undefined): Omit<Profissional, 'id'> & { readonly id?: string | undefined } {
  return {
    id: inicial?.id, tipo, nome: textoDoCampo(f, 'nome'), escritorio: textoDoCampo(f, 'escritorio'), telefone: textoDoCampo(f, 'telefone'), email: textoDoCampo(f, 'email'),
    documento: textoDoCampo(f, 'documento'), chavePix: textoDoCampo(f, 'chavePix'), percentualPadrao: COM_PERCENTUAL.has(tipo) ? percentual(textoDoCampo(f, 'percentual')) : undefined,
    ativo: inicial?.ativo ?? true, perfilId: inicial?.perfilId,
  };
}

/** Tipo de partida e tipos que o formulário oferece (cadastro da equipe não troca de tipo). */
function tiposDoForm(inicial: Profissional | undefined, tipoInicial: TipoProfissional): { readonly partida: TipoProfissional; readonly tipos: readonly TipoProfissional[] } {
  if (inicial) return { partida: inicial.tipo, tipos: COM_PERCENTUAL.has(inicial.tipo) ? TIPOS_NOVOS : [inicial.tipo] };
  return { partida: COM_PERCENTUAL.has(tipoInicial) ? tipoInicial : 'arquiteto', tipos: TIPOS_NOVOS };
}

const VAZIO: Profissional = { id: '', tipo: 'arquiteto', nome: '', escritorio: '', telefone: '', email: '', documento: '', chavePix: '', ativo: true };

export function FormProfissional({ inicial, tipoInicial, autor, aoTerminar }: Props) {
  const { partida, tipos } = tiposDoForm(inicial, tipoInicial);
  const [tipo, setTipo] = useState<TipoProfissional>(partida);
  const [erros, setErros] = useState<ErrosProfissional>({});
  const v = inicial ?? VAZIO;
  const [telefone, setTelefone] = useState(v.telefone);
  const limpar = (campo: keyof ErrosProfissional) => setErros((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== campo)));
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const dados = lerProfissional(f, tipo, inicial);
    const encontrados = validarProfissional({ ...dados, percentual: COM_PERCENTUAL.has(tipo) ? textoDoCampo(f, 'percentual') : '' });
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;
    salvarProfissional(dados, autor);
    aoTerminar();
  }
  return (
    <form onSubmit={enviar} className="grid gap-3 sm:grid-cols-2" noValidate>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Função
        <select value={tipo} onChange={(e) => setTipo(tipos.find((t) => t === e.currentTarget.value) ?? tipo)} className="h-11 clay-campo rounded-xl px-3 font-normal">
          {tipos.map((t) => <option key={t} value={t}>{ROTULO_PROFISSIONAL[t]}</option>)}
        </select>
      </label>
      <Campo rotulo="Nome" name="nome" defaultValue={v.nome} erro={erros.nome} onChange={() => limpar('nome')} />
      <Campo rotulo="Escritório / empresa" name="escritorio" defaultValue={v.escritorio} />
      <Campo rotulo="Telefone" name="telefone" inputMode="tel" placeholder="(67) 99999-9999" value={telefone} erro={erros.telefone} onChange={(e) => { limpar('telefone'); setTelefone(mascararTelefone(e.currentTarget.value)); }} />
      <Campo rotulo="E-mail" name="email" type="email" defaultValue={v.email} erro={erros.email} onChange={() => limpar('email')} />
      <Campo rotulo="CPF / CNPJ" name="documento" inputMode="numeric" defaultValue={v.documento} erro={erros.documento} onChange={() => limpar('documento')} />
      <Campo rotulo="Chave Pix (para pagamento)" name="chavePix" defaultValue={v.chavePix} />
      {COM_PERCENTUAL.has(tipo) ? (
        <Campo rotulo={tipo === 'arquiteto' ? 'RT padrão (%)' : 'Comissão de indicação (%)'} name="percentual" inputMode="decimal" defaultValue={v.percentualPadrao?.toString() ?? ''} placeholder="vazio = padrão da loja" erro={erros.percentual} onChange={() => limpar('percentual')} />
      ) : null}
      <div className="flex gap-2 sm:col-span-2">
        <Botao type="submit">Salvar</Botao>
        <Botao type="button" variante="secundario" onClick={aoTerminar}>Cancelar</Botao>
      </div>
    </form>
  );
}
