/**
 * DMC:    FTT-30-40-30-400A
 * Título: Comercial › Clientes › Quem trouxe o contato e arquiteto do projeto
 * BREX:   FTT-00-00-00-022A
 */
import { ROTULO_CAPTACAO, type Profissional, type TipoCaptacao } from '../../00-base/schemas';

export interface ValorCaptacao {
  readonly captacaoTipo: TipoCaptacao;
  readonly captacao: string;
  readonly arquiteto: string;
}

const TIPOS: readonly TipoCaptacao[] = ['vendedora', 'arquiteto', 'indicador'];
const SELECT = 'h-11 w-full clay-campo rounded-xl px-3 text-sm';

interface Props {
  readonly valor: ValorCaptacao;
  readonly profissionais: readonly Profissional[];
  readonly vendedora: string;
  readonly aoMudar: (v: ValorCaptacao) => void;
}

function nomesDo(tipo: TipoCaptacao, profissionais: readonly Profissional[]): string[] {
  return profissionais.filter((p) => p.ativo && p.tipo === tipo).map((p) => p.nome);
}

export function SeletorCaptacao({ valor, profissionais, vendedora, aoMudar }: Props) {
  const arquitetos = nomesDo('arquiteto', profissionais);
  function trocarTipo(tipo: TipoCaptacao) {
    const primeiro = tipo === 'vendedora' ? vendedora : (nomesDo(tipo, profissionais)[0] ?? '');
    aoMudar({ captacaoTipo: tipo, captacao: primeiro, arquiteto: tipo === 'arquiteto' ? primeiro : valor.arquiteto });
  }
  function trocarNome(nome: string) {
    aoMudar({ ...valor, captacao: nome, arquiteto: valor.captacaoTipo === 'arquiteto' ? nome : valor.arquiteto });
  }
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium">Quem trouxe o contato</legend>
      <div className="grid grid-cols-3 gap-2">
        {TIPOS.map((t) => (
          <button key={t} type="button" aria-pressed={valor.captacaoTipo === t} onClick={() => trocarTipo(t)}
            className={`h-10 rounded-lg border text-sm font-medium ${valor.captacaoTipo === t ? 'border-primaria bg-primaria-suave text-primaria-escura' : 'border-borda'}`}>
            {ROTULO_CAPTACAO[t]}
          </button>
        ))}
      </div>
      {valor.captacaoTipo === 'vendedora' ? null : (
        <label className="flex flex-col gap-1 text-sm font-medium">
          {valor.captacaoTipo === 'arquiteto' ? 'Arquiteto(a) que trouxe (também é o arquiteto do projeto)' : 'Quem indicou'}
          <select value={valor.captacao} onChange={(e) => trocarNome(e.currentTarget.value)} className={`${SELECT} font-normal`}>
            {nomesDo(valor.captacaoTipo, profissionais).map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      )}
      {valor.captacaoTipo === 'arquiteto' ? null : (
        <label className="mt-1 flex flex-col gap-1 text-sm font-medium">
          Arquiteto do projeto (se houver)
          <select value={valor.arquiteto} onChange={(e) => aoMudar({ ...valor, arquiteto: e.currentTarget.value })} className={`${SELECT} font-normal`}>
            <option value="">Sem arquiteto</option>
            {arquitetos.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      )}
      <p className="text-xs text-texto-suave">Falta alguém? Cadastre em Comercial › Profissionais.</p>
    </fieldset>
  );
}
