/**
 * DMC:    FTT-30-70-95-400A
 * Título: Comercial › Gestão › Regras & Automações (catálogo das regras e matriz de permissões)
 * BREX:   FTT-00-00-00-022A
 */
import { Check, Database, Minus, Zap } from 'lucide-react';
import { Painel } from '@/components/ui';
import { PAPEIS, type Area } from '@/features/10-acesso';
import { linhaDePermissao, REGRAS, type GrupoRegra, type LinhaPermissao } from '../regras';

const GRUPOS: readonly GrupoRegra[] = ['Funil', 'Agenda', 'Negociação', 'Contrato', 'Alertas'];
const ROTULO_AREA: Readonly<Record<Area, string>> = { comercial: 'Comercial', pos_venda: 'Pós-venda', financeiro: 'Financeiro', administracao: 'Administração' };
const TH = 'py-1.5 pr-3 text-left font-medium text-texto-suave';
const TD = 'py-1.5 pr-3';

function Sim({ ok }: { readonly ok: boolean }) {
  return ok ? <Check size={15} className="text-sucesso" aria-label="sim" /> : <Minus size={15} className="text-texto-suave" aria-label="não" />;
}

function Grupo({ grupo }: { readonly grupo: GrupoRegra }) {
  const regras = REGRAS.filter((r) => r.grupo === grupo);
  return (
    <Painel titulo={`${grupo} (${regras.length})`}>
      <ul className="flex flex-col gap-2">
        {regras.map((r) => (
          <li key={r.quando} className="rounded-2xl border border-borda/70 p-3 text-sm">
            <p className="flex items-start gap-2 font-semibold"><Zap size={14} className="mt-0.5 shrink-0 text-primaria" aria-hidden />Quando: {r.quando}</p>
            <p className="ml-6">Então: {r.entao}</p>
            {r.garantidoNoBanco ? <p className="mt-1 ml-6 flex items-center gap-1 text-xs text-petroleo"><Database size={12} aria-hidden /> O banco também garante</p> : null}
          </li>
        ))}
      </ul>
    </Painel>
  );
}

function LinhaMatriz({ l }: { readonly l: LinhaPermissao }) {
  return (
    <tr className="border-b border-borda/60">
      <td className={`${TD} font-medium`}>{l.rotulo}</td>
      <td className={TD}>{l.areas.map((a) => ROTULO_AREA[a]).join(', ')}</td>
      <td className={TD}>{l.negocios}</td>
      <td className={`${TD} tabular-nums`}>{l.aprovaAtePct === null ? '—' : l.aprovaAtePct === 100 ? 'qualquer' : `até ${l.aprovaAtePct}%`}</td>
      <td className={TD}><Sim ok={l.gestao} /></td>
      <td className={TD}><Sim ok={l.parametros} /></td>
    </tr>
  );
}

export function TelaRegras() {
  return (
    <section className="flex flex-col gap-4">
      <Painel>
        <h1 className="text-sm font-semibold tracking-wide uppercase">Regras e automações do comercial</h1>
        <p className="text-sm text-texto-suave">Tudo o que o sistema já faz sozinho. Regras marcadas com o banco valem mesmo fora da tela.</p>
      </Painel>
      <div className="grid gap-4 lg:grid-cols-2">{GRUPOS.map((g) => <Grupo key={g} grupo={g} />)}</div>
      <Painel titulo="Matriz de permissões">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-borda"><th className={TH}>Perfil</th><th className={TH}>Áreas</th><th className={TH}>Negócios que vê</th><th className={TH}>Aprova desconto</th><th className={TH}>Gestão</th><th className={TH}>Parâmetros</th></tr></thead>
            <tbody>{PAPEIS.map((p) => <LinhaMatriz key={p} l={linhaDePermissao(p)} />)}</tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-texto-suave">Gestão: aprovações, comissões e auditoria. A alçada usa os limites de 5% e 15%.</p>
      </Painel>
    </section>
  );
}
