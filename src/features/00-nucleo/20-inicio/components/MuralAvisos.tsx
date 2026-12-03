/**
 * DMC:    FTT-00-40-30-400A
 * Título: Núcleo › Início › Mural de avisos gerais (leitura para todos, publicação pela gestão)
 * BREX:   FTT-00-00-00-022A
 */
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Megaphone, Pin, X } from 'lucide-react';
import { Botao, Campo } from '@/components/ui';
import type { Perfil } from '@/features/10-acesso';
import { arquivarAviso, carregarAvisos, novoAviso, podePublicarAviso, publicarAviso, ROTULO_TOM, TONS, type Aviso, type TomAviso } from '../avisos';

const COR_TOM: Readonly<Record<TomAviso, string>> = {
  geral: 'bg-[var(--clay-ceu)]',
  importante: 'bg-[var(--clay-coral)]',
  comemoracao: 'bg-[var(--clay-lilas)]',
};
const texto = (v: FormDataEntryValue | null): string => (typeof v === 'string' ? v : '');
/** Horário da loja (Campo Grande), igual ao relógio, mesmo com o computador em outro fuso. */
const DATA = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Campo_Grande', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
/** Tempo para desfazer o arquivamento antes de gravar. */
const ESPERA_DESFAZER_MS = 6000;

interface Pendente { readonly id: string; readonly titulo: string }

/** Arquiva só depois de alguns segundos, com a chance de desfazer. */
function useDesfazer(gravar: (id: string) => void) {
  const [pendente, setPendente] = useState<Pendente | null>(null);
  const espera = useRef<number | undefined>(undefined);
  const atual = useRef<Pendente | null>(null);
  const concluir = useCallback(() => {
    window.clearTimeout(espera.current);
    if (atual.current) gravar(atual.current.id);
    atual.current = null;
    setPendente(null);
  }, [gravar]);
  useEffect(() => () => { window.clearTimeout(espera.current); if (atual.current) gravar(atual.current.id); }, [gravar]);
  const agendar = (p: Pendente) => {
    if (atual.current) concluir();
    atual.current = p;
    setPendente(p);
    espera.current = window.setTimeout(concluir, ESPERA_DESFAZER_MS);
  };
  const cancelar = () => { window.clearTimeout(espera.current); atual.current = null; setPendente(null); };
  return { pendente, agendar, cancelar };
}

function ItemAviso({ a, podeArquivar, arquivar }: { readonly a: Aviso; readonly podeArquivar: boolean; readonly arquivar: (id: string) => void }) {
  return (
    <li className={`rounded-3xl p-4 shadow-[inset_0_2px_3px_rgb(255_255_255/0.7)] ${COR_TOM[a.tom]}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="flex items-center gap-1.5 font-semibold">{a.fixado ? <Pin size={14} aria-label="Fixado" /> : null}{a.titulo}</p>
        {podeArquivar ? <button type="button" onClick={() => arquivar(a.id)} aria-label={`Arquivar o aviso ${a.titulo}`} title="Arquivar" className="rounded-full p-1 text-texto-suave hover:bg-superficie/60 hover:text-texto"><X size={14} aria-hidden /></button> : null}
      </div>
      {a.texto ? <p className="mt-1 text-sm whitespace-pre-line">{a.texto}</p> : null}
      <p className="mt-2 text-[11px] text-texto-suave">{ROTULO_TOM[a.tom]} · {a.autor || 'Equipe'} · {DATA.format(new Date(a.created_at))}</p>
    </li>
  );
}

function FormAviso({ publicar }: { readonly publicar: (titulo: string, texto: string, tom: TomAviso, fixado: boolean) => Promise<string> }) {
  const [erro, setErro] = useState('');
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const tom = TONS.find((t) => t === d.get('tom')) ?? 'geral';
    const msg = await publicar(texto(d.get('titulo')), texto(d.get('texto')), tom, d.get('fixado') === 'on');
    setErro(msg);
    if (!msg) form.reset();
  }
  return (
    <form onSubmit={(e) => void enviar(e)} className="flex flex-col gap-2 border-t border-borda/70 pt-3">
      <Campo rotulo="Novo aviso" name="titulo" placeholder="Título" maxLength={120} erro={erro || undefined} />
      <textarea name="texto" rows={2} maxLength={1000} placeholder="Detalhes (opcional)" aria-label="Detalhes do aviso" className="clay-campo rounded-2xl px-4 py-2 text-sm" />
      <div className="flex flex-wrap items-center gap-3">
        <select name="tom" aria-label="Tipo do aviso" className="clay h-10 rounded-full px-4 text-sm">{TONS.map((t) => <option key={t} value={t}>{ROTULO_TOM[t]}</option>)}</select>
        <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="fixado" /> Fixar no topo</label>
        <Botao type="submit" className="ml-auto">Publicar</Botao>
      </div>
    </form>
  );
}

export function MuralAvisos({ perfil }: { readonly perfil: Perfil }) {
  const [avisos, setAvisos] = useState<Aviso[] | null>(null);
  const [falha, setFalha] = useState('');
  const gestao = podePublicarAviso(perfil.papel);
  const recarregar = useCallback(() => {
    carregarAvisos().then(setAvisos, (e: unknown) => { setAvisos([]); setFalha(e instanceof Error ? e.message : 'Erro ao ler os avisos.'); });
  }, []);
  useEffect(recarregar, [recarregar]);

  async function publicar(titulo: string, texto: string, tom: TomAviso, fixado: boolean): Promise<string> {
    const r = novoAviso.safeParse({ titulo, texto, tom, fixado });
    if (!r.success) return r.error.issues[0]?.message ?? 'Aviso inválido.';
    try { await publicarAviso(r.data, perfil.nome); recarregar(); return ''; } catch (e) { return e instanceof Error ? e.message : 'Erro ao publicar.'; }
  }
  const gravarArquivo = useCallback((id: string) => { arquivarAviso(id).then(recarregar, (e: unknown) => setFalha(e instanceof Error ? e.message : 'Erro ao arquivar.')); }, [recarregar]);
  const desfazer = useDesfazer(gravarArquivo);
  const visiveis = avisos?.filter((a) => a.id !== desfazer.pendente?.id);

  return (
    <section aria-label="Avisos" className="clay flex h-full flex-col gap-3 rounded-[2rem] p-5">
      <h2 className="flex items-center gap-2 font-semibold"><Megaphone size={18} aria-hidden className="text-primaria" /> Avisos</h2>
      {falha ? <p role="alert" className="text-sm text-erro">{falha}</p> : null}
      {avisos === null ? <p className="text-sm text-texto-suave">Carregando…</p> : null}
      {visiveis?.length === 0 && !falha ? <p className="text-sm text-texto-suave">Nenhum aviso no momento.</p> : null}
      <ul className="-mx-1 flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-1 py-1">{visiveis?.map((a) => <ItemAviso key={a.id} a={a} podeArquivar={gestao} arquivar={(id) => desfazer.agendar({ id, titulo: a.titulo })} />)}</ul>
      {desfazer.pendente ? (
        <p role="status" className="flex items-center justify-between gap-3 rounded-2xl bg-chumbo px-3 py-2 text-sm text-white">
          <span className="min-w-0 truncate">Aviso “{desfazer.pendente.titulo}” arquivado.</span>
          <button type="button" onClick={desfazer.cancelar} className="shrink-0 font-semibold text-primaria-suave underline">Desfazer</button>
        </p>
      ) : null}
      {gestao ? <FormAviso publicar={publicar} /> : null}
    </section>
  );
}
