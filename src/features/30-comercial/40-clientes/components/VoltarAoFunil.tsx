/**
 * DMC:    FTT-30-40-60-400A
 * Título: Comercial › Clientes › Colocar o cliente de novo no funil, já na etapa escolhida
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Filter } from 'lucide-react';
import { Botao } from '@/components/ui';
import type { Perfil } from '@/features/10-acesso';
import { colocarNoFunil } from '../../00-base/acoes-negocio';
import { etapasDeVoltaAoFunil } from '../../00-base/logic';
import { ROTULO_ETAPA, type Cliente, type Etapa, type Negocio, type Profissional, type TipoNegocio } from '../../00-base/schemas';
import { useComercial } from '../../00-base/store';
import { Dialogo } from '../../10-funil/components/Dialogo';

type Funil = TipoNegocio | 'operacao';

const FUNIS: readonly { readonly valor: Funil; readonly rotulo: string; readonly ligado: boolean }[] = [
  { valor: 'planejados', rotulo: 'Comercial (planejados)', ligado: true },
  { valor: 'soltos', rotulo: 'Comercial (móveis soltos)', ligado: true },
  { valor: 'operacao', rotulo: 'Operação', ligado: false },
];
const SELECT = 'h-11 clay-campo rounded-xl px-3 text-sm font-normal';

/** Quem atende: quem atendeu o último negócio, se ainda for vendedora ativa; senão a pessoa logada ou a primeira vendedora. */
function vendedoraPadrao(perfil: Perfil, anteriores: readonly Negocio[], vendedoras: readonly Profissional[]): string {
  const nomes = vendedoras.map((v) => v.nome);
  const ultima = anteriores.find((n) => nomes.includes(n.vendedora))?.vendedora;
  return ultima ?? nomes.find((v) => v === perfil.nome || v === perfil.nome.split(' ')[0]) ?? nomes[0] ?? perfil.nome;
}

interface PropsCampos {
  readonly tipo: TipoNegocio;
  readonly etapa: Etapa;
  readonly vendedora: string;
  readonly vendedoras: readonly Profissional[];
  readonly aberto: Negocio | undefined;
  readonly aoMudarEtapa: (e: Etapa) => void;
  readonly aoMudarVendedora: (v: string) => void;
}

/** Etapa e quem atende, para os funis comerciais. */
function CamposComercial({ tipo, etapa, vendedora, vendedoras, aberto, aoMudarEtapa, aoMudarVendedora }: PropsCampos) {
  const etapas = etapasDeVoltaAoFunil(tipo);
  return (
    <>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Etapa
        <select value={etapa} onChange={(e) => aoMudarEtapa(etapas.find((x) => x === e.currentTarget.value) ?? 'lead')} className={SELECT}>
          {etapas.map((x) => <option key={x} value={x}>{ROTULO_ETAPA[x]}</option>)}
        </select>
        <span className="text-xs font-normal text-texto-suave">Contrato não aparece: ele só entra pela emissão do contrato.</span>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Quem vai atender
        <select value={vendedora} onChange={(e) => aoMudarVendedora(e.currentTarget.value)} className={SELECT}>
          {vendedoras.length === 0 ? <option value="">Nenhuma vendedora cadastrada</option> : null}
          {vendedoras.map((v) => <option key={v.id} value={v.nome}>{v.nome}</option>)}
        </select>
      </label>
      <p className="text-xs text-texto-suave">
        Abre um negócio novo para o cliente, com o mesmo quem trouxe e arquiteto do último negócio. Os negócios anteriores ficam como estão.
      </p>
      {aberto ? <p className="rounded-lg bg-alerta/10 p-2 text-xs text-alerta">Este cliente já tem um negócio de {tipo === 'planejados' ? 'planejados' : 'móveis soltos'} aberto em {ROTULO_ETAPA[aberto.etapa]}. Confirmando, ele fica com dois.</p> : null}
    </>
  );
}

function Janela({ cliente, perfil, aoFechar }: { readonly cliente: Cliente; readonly perfil: Perfil; readonly aoFechar: () => void }) {
  const navegar = useNavigate();
  const { negocios, profissionais } = useComercial();
  const vendedoras = profissionais.filter((p) => p.ativo && p.tipo === 'vendedora');
  const doCliente = negocios.filter((n) => n.clienteId === cliente.id);
  const [funil, setFunil] = useState<Funil>('planejados');
  const [etapa, setEtapa] = useState<Etapa>('lead');
  const [vendedora, setVendedora] = useState(() => vendedoraPadrao(perfil, doCliente, vendedoras));
  const tipo: TipoNegocio = funil === 'soltos' ? 'soltos' : 'planejados';
  const aberto = doCliente.find((n) => n.tipo === tipo && n.situacao === 'aberto');

  function trocarFunil(f: Funil) {
    setFunil(f);
    if (f !== 'operacao' && !etapasDeVoltaAoFunil(f).includes(etapa)) setEtapa('lead');
  }

  function confirmar() {
    if (funil === 'operacao' || vendedora === '') return;
    const id = colocarNoFunil({ clienteId: cliente.id, tipo, etapa, vendedora, autor: perfil.nome });
    aoFechar();
    if (id) void navegar(`/comercial/negocios/${id}`);
  }

  return (
    <Dialogo titulo={`Colocar ${cliente.nome} no funil`} aoFechar={aoFechar}>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Funil</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {FUNIS.map((f) => (
            <button key={f.valor} type="button" aria-pressed={funil === f.valor} onClick={() => trocarFunil(f.valor)}
              className={`min-h-11 rounded-lg border px-2 py-1.5 text-sm leading-tight font-medium ${funil === f.valor ? 'border-primaria bg-primaria-suave text-primaria-escura' : 'border-borda'} ${f.ligado ? '' : 'text-texto-suave'}`}>
              {f.rotulo}
            </button>
          ))}
        </div>
      </fieldset>
      {funil === 'operacao' ? (
        <p className="rounded-lg bg-alerta/10 p-3 text-sm text-alerta">
          O funil da operação ainda é de exemplo e não grava no banco. Esta opção passa a funcionar quando ele for ligado ao banco.
        </p>
      ) : (
        <CamposComercial tipo={tipo} etapa={etapa} vendedora={vendedora} vendedoras={vendedoras} aberto={aberto} aoMudarEtapa={setEtapa} aoMudarVendedora={setVendedora} />
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Botao variante="fantasma" onClick={aoFechar}>Cancelar</Botao>
        <Botao onClick={confirmar} disabled={funil === 'operacao' || vendedora === ''}>Colocar no funil</Botao>
      </div>
    </Dialogo>
  );
}

/** Botão da ficha do cliente que abre a janela de volta ao funil. */
export function BotaoVoltarAoFunil({ cliente, perfil }: { readonly cliente: Cliente; readonly perfil: Perfil }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <Botao onClick={() => setAberta(true)} className="h-10"><Filter size={16} aria-hidden /> Colocar no funil</Botao>
      {aberta ? <Janela cliente={cliente} perfil={perfil} aoFechar={() => setAberta(false)} /> : null}
    </>
  );
}
