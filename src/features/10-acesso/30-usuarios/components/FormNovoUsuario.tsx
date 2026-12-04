/**
 * DMC:    FTT-10-30-00-410A
 * Título: Identidade e acesso › Usuários › Formulário de novo login (senha digitada ou gerada) e cartão da senha
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Check, Copy, KeyRound } from 'lucide-react';
import { Botao, Campo } from '@/components/ui';
import { PAPEIS, papelSchema, ROTULO_PAPEL, type Papel } from '../../10-sessao/schemas';
import { novoUsuarioSchema, ROTULO_EQUIPE, TIPO_DO_PAPEL, type CadastroEquipe, type NovoUsuario, type TipoEquipe } from '../api';

type Erros = Partial<Record<keyof NovoUsuario, string | undefined>>;

/** Escolhe o cadastro da equipe (vendedor ou projetista) que o login vai ocupar; preenche nome e e-mail vazios. */
function SeletorCadastro({ tipo, equipe }: { readonly tipo: TipoEquipe; readonly equipe: readonly CadastroEquipe[] }) {
  const livres = equipe.filter((c) => c.tipo === tipo && c.perfil_id === null && c.ativo);
  function preencher(e: ChangeEvent<HTMLSelectElement>) {
    const c = livres.find((x) => x.id === e.currentTarget.value);
    const form = e.currentTarget.form;
    if (!c || !form) return;
    for (const [campo, valor] of [['nome', c.nome], ['email', c.email]] as const) {
      const el = form.elements.namedItem(campo);
      if (el instanceof HTMLInputElement && el.value.trim() === '') el.value = valor;
    }
  }
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium sm:col-span-2">
      Cadastro na equipe ({ROTULO_EQUIPE[tipo]})
      <select name="profissionalId" defaultValue="" onChange={preencher} className="h-11 w-full min-w-0 clay-campo rounded-xl px-3 font-normal">
        <option value="">Automático: acha pelo e-mail ou nome, ou cria um novo</option>
        {livres.map((c) => <option key={c.id} value={c.id}>{c.nome}{c.email ? ` · ${c.email}` : ''}</option>)}
      </select>
      <span className="text-xs font-normal text-texto-suave">É por esse cadastro que a pessoa vê os próprios negócios ou a própria fila de projetos.</span>
    </label>
  );
}

function lerTexto(f: FormData, campo: string): string | undefined {
  const v = f.get(campo);
  return typeof v === 'string' && v !== '' ? v : undefined;
}

interface PropsForm {
  readonly equipe: readonly CadastroEquipe[];
  readonly enviando: boolean;
  readonly erro: string | undefined;
  readonly aoCriar: (novo: NovoUsuario) => void;
  readonly aoCancelar: () => void;
}

export function FormNovoUsuario({ equipe, enviando, erro, aoCriar, aoCancelar }: PropsForm) {
  const [erros, setErros] = useState<Erros>({});
  const [papel, setPapel] = useState<Papel>('vendedor');
  const tipo = TIPO_DO_PAPEL[papel];
  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const f = new FormData(evento.currentTarget);
    const r = novoUsuarioSchema.safeParse({
      nome: f.get('nome'), email: f.get('email'), telefone: f.get('telefone'), papel: f.get('papel'),
      senha: lerTexto(f, 'senha'), exigirTroca: f.get('exigirTroca') === 'sim', profissionalId: lerTexto(f, 'profissionalId'),
    });
    if (!r.success) {
      const c = r.error.flatten().fieldErrors;
      setErros({ nome: c.nome?.[0], email: c.email?.[0], papel: c.papel?.[0] && 'Escolha o perfil.', senha: c.senha?.[0] });
      return;
    }
    setErros({});
    aoCriar(r.data);
  }
  return (
    <form onSubmit={enviar} noValidate className="grid gap-3 sm:grid-cols-2">
      <Campo rotulo="Nome" name="nome" autoComplete="off" erro={erros.nome} />
      <Campo rotulo="E-mail (é o login)" name="email" type="email" autoComplete="off" erro={erros.email} />
      <Campo rotulo="Telefone (opcional)" name="telefone" inputMode="tel" placeholder="(67) 99999-9999" />
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Perfil
        <select name="papel" value={papel} onChange={(e) => setPapel(papelSchema.catch(papel).parse(e.currentTarget.value))} className="h-11 clay-campo rounded-xl px-3 font-normal">
          {PAPEIS.map((p) => <option key={p} value={p}>{ROTULO_PAPEL[p]}</option>)}
        </select>
      </label>
      {tipo ? <SeletorCadastro key={tipo} tipo={tipo} equipe={equipe} /> : null}
      <Campo rotulo="Senha inicial" name="senha" type="password" autoComplete="new-password" erro={erros.senha} placeholder="Em branco: o sistema gera uma" />
      <label className="flex items-center gap-2 self-end pb-2.5 text-sm">
        <input type="checkbox" name="exigirTroca" value="sim" className="h-4 w-4 accent-primaria" />
        Pedir para a pessoa trocar no primeiro acesso
      </label>
      <p className="text-xs text-texto-suave sm:col-span-2">
        Digite a senha inicial (pelo menos 6 caracteres) ou deixe em branco para o sistema gerar uma provisória, que a pessoa troca no primeiro acesso.
        Depois, cada um muda a própria senha em Minha conta.
      </p>
      {erro ? <p role="alert" className="rounded-lg bg-erro/10 p-3 text-sm text-erro sm:col-span-2">{erro}</p> : null}
      <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">
        <Botao type="button" variante="fantasma" onClick={aoCancelar}>Cancelar</Botao>
        <Botao type="submit" disabled={enviando}>{enviando ? 'Criando…' : 'Criar login'}</Botao>
      </div>
    </form>
  );
}

export interface SenhaGerada {
  readonly nome: string;
  readonly email: string;
  readonly senha: string;
  readonly aviso: string;
}

function SenhaDefinida({ gerada, aoFechar }: { readonly gerada: SenhaGerada; readonly aoFechar: () => void }) {
  return (
    <section role="status" className="clay flex min-w-0 flex-col gap-2 rounded-3xl border border-sucesso/40 p-4">
      <h2 className="flex items-center gap-2 font-semibold"><Check size={18} aria-hidden className="text-sucesso" /> Senha de {gerada.nome} salva</h2>
      <p className="text-sm text-texto-suave">
        Login: <strong className="break-all text-texto">{gerada.email}</strong>, com a senha que você digitou. A pessoa pode trocá-la quando quiser em Minha conta.
      </p>
      {gerada.aviso ? <p className="rounded-lg bg-alerta/10 p-3 text-sm text-alerta">{gerada.aviso}</p> : null}
      <Botao variante="fantasma" className="self-end" onClick={aoFechar}>Fechar</Botao>
    </section>
  );
}

export function CartaoSenha({ gerada, aoFechar }: { readonly gerada: SenhaGerada; readonly aoFechar: () => void }) {
  if (gerada.senha === '') return <SenhaDefinida gerada={gerada} aoFechar={aoFechar} />;
  return <SenhaProvisoria gerada={gerada} aoFechar={aoFechar} />;
}

function SenhaProvisoria({ gerada, aoFechar }: { readonly gerada: SenhaGerada; readonly aoFechar: () => void }) {
  const [copiada, setCopiada] = useState(false);
  const copiar = () => {
    void navigator.clipboard.writeText(gerada.senha).then(() => setCopiada(true)).catch(() => setCopiada(false));
  };
  return (
    <section role="status" className="clay flex min-w-0 flex-col gap-3 rounded-3xl border border-sucesso/40 p-4">
      <h2 className="flex items-center gap-2 font-semibold"><KeyRound size={18} aria-hidden className="text-sucesso" /> Senha provisória de {gerada.nome}</h2>
      <div className="flex flex-wrap items-center gap-2">
        <code className="clay-afundado rounded-xl px-4 py-2 font-mono text-lg tracking-wider break-all select-all">{gerada.senha}</code>
        <Botao variante="secundario" className="h-9" onClick={copiar}>
          {copiada ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />} {copiada ? 'Copiada' : 'Copiar'}
        </Botao>
      </div>
      <p className="text-sm text-texto-suave">
        Passe ao vivo para a pessoa, junto com o login <strong className="break-all text-texto">{gerada.email}</strong>.
        Ela troca a senha no primeiro acesso. Esta senha não aparece de novo.
      </p>
      {gerada.aviso ? <p className="rounded-lg bg-alerta/10 p-3 text-sm text-alerta">{gerada.aviso}</p> : null}
      <Botao variante="fantasma" className="self-end" onClick={aoFechar}>Já passei, fechar</Botao>
    </section>
  );
}
