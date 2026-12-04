/**
 * DMC:    FTT-30-50-00-400A
 * Título: Comercial › Cadastros › Profissionais (arquitetos, indicadores; projetistas, vendedoras e gerentes ligados ao login)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Pencil, Plus } from 'lucide-react';
import { Botao, Etiqueta, Painel } from '@/components/ui';
import { pode, type Perfil } from '@/features/10-acesso';
import { salvarProfissional } from '../../00-base/acoes-cadastro';
import { ROTULO_PROFISSIONAL, type Profissional, type TipoProfissional } from '../../00-base/schemas';
import { useComercial } from '../../00-base/store';
import { FormProfissional } from './FormProfissional';

/** Abas da tela: uma por tipo, e os dois gerentes juntos. */
interface Grupo { readonly id: string; readonly rotulo: string; readonly tipos: readonly TipoProfissional[] }
const GRUPOS: readonly [Grupo, ...Grupo[]] = [
  { id: 'arquiteto', rotulo: ROTULO_PROFISSIONAL.arquiteto, tipos: ['arquiteto'] },
  { id: 'indicador', rotulo: ROTULO_PROFISSIONAL.indicador, tipos: ['indicador'] },
  { id: 'projetista', rotulo: ROTULO_PROFISSIONAL.projetista, tipos: ['projetista'] },
  { id: 'vendedora', rotulo: ROTULO_PROFISSIONAL.vendedora, tipos: ['vendedora'] },
  { id: 'gerentes', rotulo: 'Gerentes', tipos: ['gerente_comercial', 'gerente_projetos'] },
];
const GERENTES: ReadonlySet<TipoProfissional> = new Set<TipoProfissional>(['gerente_comercial', 'gerente_projetos']);
/** Vendedores, projetistas e gerentes nascem do login (Usuários e acessos); arquitetos e indicadores são cadastrados aqui. */
const DA_EQUIPE: ReadonlySet<TipoProfissional> = new Set<TipoProfissional>(['vendedora', 'projetista', ...GERENTES]);
const doGrupo = (g: Grupo, p: Profissional): boolean => g.tipos.includes(p.tipo);

function SeloLogin({ p }: { readonly p: Profissional }) {
  if (!DA_EQUIPE.has(p.tipo)) return null;
  return p.perfilId ? <Etiqueta tom="sucesso">Com login</Etiqueta> : <Etiqueta tom="alerta">Sem login</Etiqueta>;
}

function AvisoEquipe({ diretoria }: { readonly diretoria: boolean }) {
  return (
    <div className="clay-afundado flex flex-wrap items-center gap-3 rounded-2xl p-3 text-sm">
      <p className="min-w-0 flex-1 basis-64 text-texto-suave">
        Vendedores, projetistas e gerentes vêm dos logins: ao criar o login em Usuários e acessos, a pessoa entra aqui ligada a ele.
        É essa ligação que mostra a cada um os próprios negócios e a própria fila.
      </p>
      {diretoria ? <Link to="/administracao" className="clay inline-flex h-9 items-center gap-1.5 rounded-full px-4 font-medium"><KeyRound size={14} aria-hidden /> Usuários e acessos</Link> : null}
    </div>
  );
}
function Abas({ grupo, setGrupo, profissionais }: { readonly grupo: Grupo; readonly setGrupo: (g: Grupo) => void; readonly profissionais: readonly Profissional[] }) {
  return (
    <div className="clay-afundado flex max-w-full gap-1 self-start overflow-x-auto rounded-full p-1.5" role="tablist">
      {GRUPOS.map((g) => (
        <button key={g.id} role="tab" aria-selected={grupo.id === g.id} onClick={() => setGrupo(g)} className={`rounded-full px-4 py-1.5 text-sm font-medium whitespace-nowrap ${grupo.id === g.id ? 'clay-primario text-white' : 'text-texto-suave hover:text-texto'}`}>
          {g.rotulo} ({profissionais.filter((p) => doGrupo(g, p)).length})
        </button>
      ))}
    </div>
  );
}

type Edicao = { readonly modo: 'novo' } | { readonly modo: 'editar'; readonly p: Profissional } | null;

function PainelEdicao({ edicao, tipo, autor, aoTerminar }: { readonly edicao: Edicao; readonly tipo: TipoProfissional; readonly autor: string; readonly aoTerminar: () => void }) {
  if (!edicao) return null;
  return (
    <Painel titulo={edicao.modo === 'novo' ? 'Novo profissional' : `Editar ${edicao.p.nome}`}>
      <FormProfissional key={edicao.modo === 'novo' ? 'novo' : edicao.p.id} inicial={edicao.modo === 'editar' ? edicao.p : undefined} tipoInicial={tipo} autor={autor} aoTerminar={aoTerminar} />
    </Painel>
  );
}

function Linha({ p, negocios, aoEditar, autor }: { readonly p: Profissional; readonly negocios: number; readonly aoEditar: (() => void) | null; readonly autor: string }) {
  return (
    <li className={`flex flex-wrap items-center gap-3 py-3 ${p.ativo ? '' : 'opacity-50'}`}>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">{p.nome} {GERENTES.has(p.tipo) ? <Etiqueta tom="petroleo">{ROTULO_PROFISSIONAL[p.tipo]}</Etiqueta> : null} <SeloLogin p={p} /> {p.percentualPadrao !== undefined ? <Etiqueta tom="petroleo">{p.tipo === 'arquiteto' ? 'RT' : 'Comissão'} {p.percentualPadrao}%</Etiqueta> : null}</p>
        <p className="text-xs text-texto-suave">{[p.escritorio, p.telefone, p.email].filter(Boolean).join(' · ') || 'Sem contato'}</p>
      </div>
      {GERENTES.has(p.tipo) ? null : <span className="text-xs text-texto-suave">{negocios} {negocios === 1 ? 'negócio' : 'negócios'}</span>}
      {aoEditar ? (
        <>
          <Botao variante="fantasma" className="h-8" onClick={() => salvarProfissional({ ...p, ativo: !p.ativo }, autor)}>{p.ativo ? 'Desativar' : 'Reativar'}</Botao>
          <Botao variante="fantasma" className="h-8" onClick={aoEditar} aria-label={`Editar ${p.nome}`}><Pencil size={14} aria-hidden /></Botao>
        </>
      ) : null}
    </li>
  );
}

export function TelaProfissionais({ perfil }: { readonly perfil: Perfil }) {
  const { profissionais, negocios } = useComercial();
  const [grupo, setGrupo] = useState<Grupo>(GRUPOS[0]);
  const [edicao, setEdicao] = useState<Edicao>(null);
  const contar = (nome: string): number => negocios.filter((n) => [n.captacao, n.arquiteto, n.projetista, n.vendedora].includes(nome)).length;
  const lista = profissionais.filter((p) => doGrupo(grupo, p));
  const edita = pode(perfil, 'especificadores', true);
  const tipo = grupo.tipos[0] ?? 'arquiteto';
  const equipe = DA_EQUIPE.has(tipo);
  return (
    <section className="flex w-full min-w-0 flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="sr-only">Profissionais</h1>
        {edita && !equipe ? <Botao className="ml-auto" onClick={() => setEdicao({ modo: 'novo' })}><Plus size={16} aria-hidden /> Cadastrar</Botao> : null}
        {edita ? null : <p className="text-sm text-texto-suave">Seu perfil só consulta este cadastro.</p>}
      </header>
      <PainelEdicao edicao={edicao} tipo={tipo} autor={perfil.nome} aoTerminar={() => setEdicao(null)} />
      <Abas grupo={grupo} setGrupo={setGrupo} profissionais={profissionais} />
      {equipe ? <AvisoEquipe diretoria={perfil.papel === 'diretoria'} /> : null}
      <Painel>
        {lista.length === 0 ? <p className="text-sm text-texto-suave">Ninguém cadastrado ainda.</p> : null}
        <ul className="divide-y divide-borda">
          {lista.map((p) => <Linha key={p.id} p={p} negocios={contar(p.nome)} autor={perfil.nome} aoEditar={edita ? () => setEdicao({ modo: 'editar', p }) : null} />)}
        </ul>
      </Painel>
    </section>
  );
}
