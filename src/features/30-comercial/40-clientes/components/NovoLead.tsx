/**
 * DMC:    FTT-30-40-20-400A
 * Título: Comercial › Clientes › Cadastro rápido de lead
 * BREX:   FTT-00-00-00-022A
 */
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Botao, Campo } from '@/components/ui';
import { irAoPrimeiroErro } from '@/lib/formulario';
import type { Perfil } from '@/features/10-acesso';
import { criarLead } from '../../00-base/acoes-negocio';
import { ROTULO_ORIGEM, type Origem, type Profissional, type TipoCaptacao, type TipoNegocio } from '../../00-base/schemas';
import { useComercial } from '../../00-base/store';
import { mascararTelefone, telefoneValido } from '../logic';
import { CadastroCompleto, ObservacaoLead, useCadastroCompleto } from './CadastroCompleto';
import { SeletorCaptacao, type ValorCaptacao } from './SeletorCaptacao';

const ORIGENS = Object.keys(ROTULO_ORIGEM).filter((o): o is Origem => o in ROTULO_ORIGEM);
const TIPOS: readonly { readonly valor: TipoNegocio; readonly rotulo: string }[] = [
  { valor: 'planejados', rotulo: 'Planejados' },
  { valor: 'soltos', rotulo: 'Móveis soltos' },
];
const SELECT = 'h-11 clay-campo rounded-xl px-3 text-sm font-normal';

/** "Como chegou" puxa quem trouxe: arquiteto e indicação já marcam o tipo certo. */
const CAPTACAO_DA_ORIGEM: Partial<Readonly<Record<Origem, TipoCaptacao>>> = { arquiteto: 'arquiteto', indicacao: 'indicador' };

type Erros = Partial<Record<'nome' | 'telefone' | 'tipos' | 'vendedora', string>>;

/** Quem atende: a pessoa logada, se for vendedora cadastrada; senão a primeira vendedora ativa. */
function vendedoraInicial(perfil: Perfil, vendedoras: readonly Profissional[]): string {
  const primeiro = perfil.nome.split(' ')[0] ?? perfil.nome;
  return vendedoras.find((v) => v.nome === perfil.nome)?.nome ?? vendedoras.find((v) => v.nome === primeiro)?.nome ?? vendedoras[0]?.nome ?? perfil.nome;
}

function primeiroDo(tipo: TipoCaptacao, profissionais: readonly Profissional[], vendedora: string): string {
  if (tipo === 'vendedora') return vendedora;
  return profissionais.find((p) => p.ativo && p.tipo === tipo)?.nome ?? '';
}

function validar(nome: string, telefone: string, tipos: readonly TipoNegocio[], vendedora: string): Erros {
  const erros: Erros = {};
  if (nome.trim().length < 2) erros.nome = 'Informe o nome do cliente.';
  if (!telefoneValido(telefone)) erros.telefone = 'Telefone com DDD, só números. Ex.: (67) 99999-9999.';
  if (tipos.length === 0) erros.tipos = 'Escolha planejados, móveis soltos ou os dois.';
  if (vendedora === '') erros.vendedora = 'Escolha quem vai atender.';
  return erros;
}

function Interesse({ tipos, erro, alternar }: { readonly tipos: readonly TipoNegocio[]; readonly erro: string | undefined; readonly alternar: (t: TipoNegocio) => void }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium">Interesse</legend>
      <div className="grid grid-cols-2 gap-2">
        {TIPOS.map((t) => (
          <button key={t.valor} type="button" aria-pressed={tipos.includes(t.valor)} onClick={() => alternar(t.valor)}
            className={`h-11 rounded-lg border text-sm font-medium ${tipos.includes(t.valor) ? 'border-primaria bg-primaria-suave text-primaria-escura' : 'border-borda'}`}>
            {t.rotulo}
          </button>
        ))}
      </div>
      {erro ? <p role="alert" className="text-xs text-erro">{erro}</p> : <p className="text-xs text-texto-suave">Marcando os dois, o cliente entra nos dois funis, cada um com seu contrato.</p>}
    </fieldset>
  );
}

function SeletorVendedora({ valor, vendedoras, erro, aoMudar }: { readonly valor: string; readonly vendedoras: readonly Profissional[]; readonly erro: string | undefined; readonly aoMudar: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      Quem vai atender
      <select value={valor} onChange={(e) => aoMudar(e.currentTarget.value)} aria-invalid={erro ? true : undefined} className={SELECT}>
        {vendedoras.length === 0 ? <option value="">Nenhuma vendedora cadastrada</option> : null}
        {vendedoras.map((v) => <option key={v.id} value={v.nome}>{v.nome}</option>)}
      </select>
      {erro ? <span className="text-xs font-normal text-erro">{erro}</span> : null}
    </label>
  );
}

interface PropsForm {
  readonly perfil: Perfil;
  /** Depois de cadastrar: id do cliente novo e o nome. */
  readonly aoCriar: (id: string, nome: string) => void;
  /** A cada mudança: o nome digitado e se já há algo preenchido (rascunho). */
  readonly aoMexer?: (nome: string, preenchido: boolean) => void;
  readonly className?: string;
}

/** Formulário do lead, usado na página e na janela que abre por cima do funil. */
export function FormNovoLead({ perfil, aoCriar, aoMexer, className = '' }: PropsForm) {
  const { profissionais, config } = useComercial();
  const vendedoras = profissionais.filter((p) => p.ativo && p.tipo === 'vendedora');
  const [vendedora, setVendedora] = useState(() => vendedoraInicial(perfil, vendedoras));
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [origem, setOrigem] = useState<Origem>('instagram');
  const [tipos, setTipos] = useState<readonly TipoNegocio[]>(['planejados']);
  const [captacao, setCaptacao] = useState<ValorCaptacao>({ captacaoTipo: 'vendedora', captacao: vendedora, arquiteto: '' });
  const [erros, setErros] = useState<Erros>({});
  const [observacao, setObservacao] = useState('');
  const cadastro = useCadastroCompleto();
  const limpar = (campo: keyof Erros) => setErros((e) => ({ ...e, [campo]: undefined }));
  const alternar = (t: TipoNegocio) => { limpar('tipos'); setTipos(tipos.includes(t) ? tipos.filter((x) => x !== t) : [...tipos, t]); };
  const preenchido = nome.trim() !== '' || telefone !== '' || observacao.trim() !== '' || cadastro.preenchido;
  useEffect(() => { aoMexer?.(nome.trim(), preenchido); }, [aoMexer, nome, preenchido]);

  function trocarOrigem(o: Origem) {
    setOrigem(o);
    const tipo = CAPTACAO_DA_ORIGEM[o];
    if (tipo && captacao.captacaoTipo !== tipo) {
      const quem = primeiroDo(tipo, profissionais, vendedora);
      setCaptacao({ captacaoTipo: tipo, captacao: quem, arquiteto: tipo === 'arquiteto' ? quem : captacao.arquiteto });
    }
  }

  function trocarVendedora(v: string) {
    limpar('vendedora');
    setVendedora(v);
    if (captacao.captacaoTipo === 'vendedora') setCaptacao({ ...captacao, captacao: v });
  }

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const encontrados = validar(nome, telefone, tipos, vendedora);
    setErros(encontrados);
    const cadastroOk = cadastro.validar();
    if (Object.values(encontrados).some(Boolean) || !cadastroOk) { irAoPrimeiroErro(e.currentTarget); return; }
    const rtPct = profissionais.find((p) => p.nome === captacao.arquiteto)?.percentualPadrao ?? config.parametros.comissaoArquitetoPct;
    const id = criarLead({ nome: nome.trim(), telefone: mascararTelefone(telefone), origem, tipos, vendedora, rtPct, ...captacao, cadastro: cadastro.montar(), observacao });
    aoCriar(id, nome.trim());
  }

  return (
    <form onSubmit={enviar} noValidate className={`flex flex-col gap-4 ${className}`}>
      <Campo rotulo="Nome do cliente" name="nome" autoComplete="off" value={nome} erro={erros.nome} onChange={(e) => { limpar('nome'); setNome(e.currentTarget.value); }} />
      <Campo rotulo="Telefone (WhatsApp)" name="telefone" inputMode="tel" placeholder="(67) 99999-9999" value={telefone} erro={erros.telefone}
        onChange={(e) => { limpar('telefone'); setTelefone(mascararTelefone(e.currentTarget.value)); }} />
      <label className="flex flex-col gap-1 text-sm font-medium">
        Como chegou
        <select name="origem" value={origem} onChange={(e) => trocarOrigem(ORIGENS.find((o) => o === e.currentTarget.value) ?? 'loja')} className={SELECT}>
          {ORIGENS.map((o) => <option key={o} value={o}>{ROTULO_ORIGEM[o]}</option>)}
        </select>
      </label>
      <SeletorVendedora valor={vendedora} vendedoras={vendedoras} erro={erros.vendedora} aoMudar={trocarVendedora} />
      <SeletorCaptacao valor={captacao} profissionais={profissionais} vendedora={vendedora} aoMudar={setCaptacao} />
      <Interesse tipos={tipos} erro={erros.tipos} alternar={alternar} />
      <ObservacaoLead valor={observacao} aoMudar={setObservacao} />
      <CadastroCompleto c={cadastro} />
      <Botao type="submit" className="h-11">Cadastrar lead</Botao>
    </form>
  );
}

export function NovoLead({ perfil }: { readonly perfil: Perfil }) {
  const navegar = useNavigate();
  return (
    <section className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <h1 className="sr-only">Novo lead</h1>
      <FormNovoLead perfil={perfil} aoCriar={(id) => void navegar(`/comercial/clientes/${id}`)} className="clay rounded-3xl p-4 sm:p-5" />
    </section>
  );
}
