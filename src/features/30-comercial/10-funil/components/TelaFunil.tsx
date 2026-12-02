/**
 * DMC:    FTT-30-10-00-400A
 * Título: Comercial › Funil › Quadro do funil
 * BREX:   FTT-00-00-00-022A
 */
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Botao } from '@/components/ui';
import type { Perfil } from '@/features/10-acesso';
import { etapasDoTipo, podeMoverPara } from '../../00-base/logic';
import { ROTULO_PAPEL_ETAPA } from '../../00-base/etapas';
import { ROTULO_ETAPA, type Etapa, type Negocio, type PapelDeEtapa, type TipoNegocio } from '../../00-base/schemas';
import { irPara } from '../../00-base/acoes-agenda';
import { useComercial } from '../../00-base/store';
import { CartaoNegocio } from './CartaoNegocio';
import { FiltrosFunil } from './FiltrosFunil';
import { ParaHoje } from './ParaHoje';

export function TelaFunil({ perfil }: { readonly perfil: Perfil }) {
  const { negocios, clientes, config } = useComercial();
  const [tipo, setTipo] = useState<TipoNegocio>('planejados');
  const travado = perfil.papel === 'vendedor' || perfil.papel === 'projetista';
  const [vendedora, setVendedora] = useState(travado ? perfil.nome.split(' ')[0] ?? '' : '');
  const [aviso, setAviso] = useState('');
  const visiveis = useMemo(
    () => negocios.filter((n) => n.tipo === tipo && n.situacao !== 'perdido' && (vendedora === '' || n.vendedora === vendedora || n.projetista === vendedora)),
    [negocios, tipo, vendedora],
  );
  const vendedoras = [...new Set(negocios.flatMap((n) => [n.vendedora, n.projetista]).filter(Boolean))].sort();

  function soltar(negocioId: string, etapa: Etapa) {
    const n = negocios.find((x) => x.id === negocioId);
    if (!n || n.etapa === etapa) return;
    const r = podeMoverPara(n, etapa);
    if (!r.ok) { setAviso(r.motivo); return; }
    setAviso('');
    irPara(n.id, etapa, perfil.nome);
  }

  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Funil</h1>
        <Link to="/comercial/novo-lead"><Botao><Plus size={16} aria-hidden /> Novo lead</Botao></Link>
      </header>
      <FiltrosFunil tipo={tipo} setTipo={setTipo} vendedora={vendedora} setVendedora={setVendedora} vendedoras={vendedoras} travado={travado} />
      <ParaHoje negocios={visiveis} clientes={clientes} responsaveis={config.responsaveis} />
      {aviso ? <p role="alert" className="rounded-lg bg-alerta/10 p-3 text-sm text-alerta">{aviso}</p> : null}
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-4 md:-mx-8 md:px-8">
        {etapasDoTipo(tipo).map((etapa) => (
          <Coluna key={etapa} etapa={etapa} papel={config.responsaveis[etapa]} negocios={visiveis.filter((n) => n.etapa === etapa)} clientes={clientes} soltar={soltar} autor={perfil.nome} />
        ))}
      </div>
    </section>
  );
}

interface PropsColuna {
  readonly etapa: Etapa;
  readonly papel: PapelDeEtapa;
  readonly negocios: readonly Negocio[];
  readonly clientes: ReturnType<typeof useComercial>['clientes'];
  readonly soltar: (id: string, etapa: Etapa) => void;
  readonly autor: string;
}

function Coluna({ etapa, papel, negocios, clientes, soltar, autor }: PropsColuna) {
  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => soltar(e.dataTransfer.getData('text/plain'), etapa)}
      className={`flex w-64 shrink-0 flex-col gap-2 rounded-xl p-2 ${etapa === 'nutricao' ? 'bg-borda/20 opacity-90' : 'bg-borda/35'}`}
    >
      <h2 className="flex items-center justify-between px-1 pt-1 text-xs font-semibold">
        <span>{ROTULO_ETAPA[etapa]}</span>
        <span className="rounded-full bg-superficie px-2 text-texto-suave">{negocios.length}</span>
      </h2>
      <p className="-mt-1 px-1 text-[11px] text-texto-suave">Responsável: {ROTULO_PAPEL_ETAPA[papel]}</p>
      {negocios.length === 0 ? <p className="px-1 py-4 text-center text-xs text-texto-suave">Arraste um negócio para cá.</p> : null}
      {negocios.map((n) => <CartaoNegocio key={n.id} negocio={n} cliente={clientes.find((c) => c.id === n.clienteId)} autor={autor} />)}
    </div>
  );
}
