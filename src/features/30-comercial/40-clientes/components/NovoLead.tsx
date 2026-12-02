/**
 * DMC:    FTT-30-40-20-400A
 * Título: Comercial › Clientes › Cadastro rápido de lead
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Botao, Campo } from '@/components/ui';
import type { Perfil } from '@/features/10-acesso';
import { textoDoCampo } from '@/lib/formulario';
import { criarLead } from '../../00-base/acoes-negocio';
import { ROTULO_ORIGEM, type Origem, type TipoNegocio } from '../../00-base/schemas';
import { useComercial } from '../../00-base/store';
import { SeletorCaptacao, type ValorCaptacao } from './SeletorCaptacao';

const ORIGENS = Object.keys(ROTULO_ORIGEM).filter((o): o is Origem => o in ROTULO_ORIGEM);
const TIPOS: readonly { readonly valor: TipoNegocio; readonly rotulo: string }[] = [
  { valor: 'planejados', rotulo: 'Planejados' },
  { valor: 'soltos', rotulo: 'Móveis soltos' },
];

const origemDe = (v: string): Origem => ORIGENS.find((o) => o === v) ?? 'loja';

export function NovoLead({ perfil }: { readonly perfil: Perfil }) {
  const navegar = useNavigate();
  const { profissionais, config } = useComercial();
  const vendedora = perfil.nome.split(' ')[0] ?? perfil.nome;
  const [tipos, setTipos] = useState<readonly TipoNegocio[]>(['planejados']);
  const [captacao, setCaptacao] = useState<ValorCaptacao>({ captacaoTipo: 'vendedora', captacao: vendedora, arquiteto: '' });
  const [erro, setErro] = useState('');
  const alternar = (t: TipoNegocio) => setTipos(tipos.includes(t) ? tipos.filter((x) => x !== t) : [...tipos, t]);

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const nome = textoDoCampo(f, 'nome');
    const telefone = textoDoCampo(f, 'telefone');
    if (nome.length < 2 || telefone.length < 8) { setErro('Informe nome e telefone com DDD.'); return; }
    if (tipos.length === 0) { setErro('Escolha planejados, móveis soltos ou os dois.'); return; }
    const rtPct = profissionais.find((p) => p.nome === captacao.arquiteto)?.percentualPadrao ?? config.parametros.comissaoArquitetoPct;
    const id = criarLead({ nome, telefone, origem: origemDe(textoDoCampo(f, 'origem')), tipos, vendedora, rtPct, ...captacao });
    void navegar(`/comercial/clientes/${id}`);
  }

  return (
    <section className="mx-auto flex max-w-md flex-col gap-4">
      <h1 className="text-2xl font-semibold">Novo lead</h1>
      <form onSubmit={enviar} className="flex flex-col gap-4 rounded-xl border border-borda bg-superficie p-4">
        <Campo rotulo="Nome do cliente" name="nome" autoComplete="off" required />
        <Campo rotulo="Telefone (WhatsApp)" name="telefone" inputMode="tel" required />
        <label className="flex flex-col gap-1 text-sm font-medium">
          Como chegou
          <select name="origem" defaultValue="instagram" className="h-11 rounded-lg border border-borda bg-superficie px-3 font-normal">
            {ORIGENS.map((o) => <option key={o} value={o}>{ROTULO_ORIGEM[o]}</option>)}
          </select>
        </label>
        <SeletorCaptacao valor={captacao} profissionais={profissionais} vendedora={vendedora} aoMudar={setCaptacao} />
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
          <p className="text-xs text-texto-suave">Marcando os dois, o cliente entra nos dois funis, cada um com seu contrato.</p>
        </fieldset>
        {erro ? <p role="alert" className="text-sm text-erro">{erro}</p> : null}
        <Botao type="submit" className="h-11">Cadastrar lead</Botao>
      </form>
    </section>
  );
}
