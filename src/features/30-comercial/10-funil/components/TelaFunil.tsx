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
import { ROTULO_ETAPA, type Etapa, type Negocio, type TipoNegocio } from '../../00-base/schemas';
import { moverEtapa } from '../../00-base/acoes-negocio';
import { useComercial } from '../../00-base/store';
import { CartaoNegocio } from './CartaoNegocio';
import { FiltrosFunil } from './FiltrosFunil';

export function TelaFunil({ perfil }: { readonly perfil: Perfil }) {
  const { negocios, clientes } = useComercial();
  const [tipo, setTipo] = useState<TipoNegocio>('planejados');
  const [vendedora, setVendedora] = useState(perfil.papel === 'vendedor' ? perfil.nome.split(' ')[0] ?? '' : '');
  const [aviso, setAviso] = useState('');
  const visiveis = useMemo(
    () => negocios.filter((n) => n.tipo === tipo && n.situacao !== 'perdido' && (vendedora === '' || n.vendedora === vendedora)),
    [negocios, tipo, vendedora],
  );
  const vendedoras = [...new Set(negocios.map((n) => n.vendedora))].sort();

  function soltar(negocioId: string, etapa: Etapa) {
    const n = negocios.find((x) => x.id === negocioId);
    if (!n || n.etapa === etapa) return;
    const r = podeMoverPara(n, etapa);
    if (!r.ok) { setAviso(r.motivo); return; }
    setAviso('');
    moverEtapa(n.id, etapa, perfil.nome, ROTULO_ETAPA[etapa]);
  }

  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Funil</h1>
        <Link to="/comercial/novo-lead"><Botao><Plus size={16} aria-hidden /> Novo lead</Botao></Link>
      </header>
      <FiltrosFunil tipo={tipo} setTipo={setTipo} vendedora={vendedora} setVendedora={setVendedora} vendedoras={vendedoras} travado={perfil.papel === 'vendedor'} />
      {aviso ? <p role="alert" className="rounded-lg bg-alerta/10 p-3 text-sm text-alerta">{aviso}</p> : null}
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-4 md:-mx-8 md:px-8">
        {etapasDoTipo(tipo).map((etapa) => (
          <Coluna key={etapa} etapa={etapa} negocios={visiveis.filter((n) => n.etapa === etapa)} clientes={clientes} soltar={soltar} />
        ))}
      </div>
    </section>
  );
}

function Coluna({ etapa, negocios, clientes, soltar }: { readonly etapa: Etapa; readonly negocios: readonly Negocio[]; readonly clientes: ReturnType<typeof useComercial>['clientes']; readonly soltar: (id: string, etapa: Etapa) => void }) {
  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => soltar(e.dataTransfer.getData('text/plain'), etapa)}
      className="flex w-64 shrink-0 flex-col gap-2 rounded-xl bg-borda/35 p-2"
    >
      <h2 className="flex items-center justify-between px-1 py-1 text-xs font-semibold">
        <span>{ROTULO_ETAPA[etapa]}</span>
        <span className="rounded-full bg-superficie px-2 text-texto-suave">{negocios.length}</span>
      </h2>
      {negocios.length === 0 ? <p className="px-1 py-4 text-center text-xs text-texto-suave">Arraste um negócio para cá.</p> : null}
      {negocios.map((n) => <CartaoNegocio key={n.id} negocio={n} cliente={clientes.find((c) => c.id === n.clienteId)} />)}
    </div>
  );
}
