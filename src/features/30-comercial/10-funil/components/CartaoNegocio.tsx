/**
 * DMC:    FTT-30-10-10-400A
 * Título: Comercial › Funil › Cartão do negócio
 * BREX:   FTT-00-00-00-022A
 */
import { Link } from 'react-router-dom';
import { AlertTriangle, Clock, ShieldQuestion } from 'lucide-react';
import { brlCurto, dataRelativa } from '@/lib/formato';
import { alertaDoNegocio, type Alerta } from '../../00-base/logic';
import type { Cliente, Negocio } from '../../00-base/schemas';
import { calcularProposta } from '../../30-negociacao/logic';

function TextoAlerta({ alerta }: { readonly alerta: Alerta }) {
  switch (alerta.tipo) {
    case 'aprovacao':
      return <><ShieldQuestion size={13} aria-hidden /> Desconto aguardando aprovação</>;
    case 'atrasado':
      return <><Clock size={13} aria-hidden /> Contato atrasado</>;
    case 'parado':
      return <><AlertTriangle size={13} aria-hidden /> Sem contato há {alerta.dias} dias</>;
  }
}

export function CartaoNegocio({ negocio, cliente }: { readonly negocio: Negocio; readonly cliente: Cliente | undefined }) {
  const alerta = alertaDoNegocio(negocio, new Date().toISOString());
  const ativos = negocio.ambientes.filter((a) => a.ativo);
  const valor = ativos.length > 0 ? calcularProposta({ custos: ativos.map((a) => a.custoFabrica), descontoPct: negocio.descontoPct, parcelas: negocio.parcelasSaldo, comArquiteto: negocio.arquiteto !== '' }).negociado : null;
  return (
    <Link
      to={`/comercial/negocios/${negocio.id}`}
      draggable
      onDragStart={(e) => e.dataTransfer.setData('text/plain', negocio.id)}
      className="block rounded-lg border border-borda bg-superficie p-3 shadow-[0_1px_0_rgba(0,0,0,0.03)] transition hover:border-primaria/50"
    >
      <p className="text-sm font-semibold leading-snug">{cliente?.nome ?? negocio.titulo}</p>
      <p className="mt-0.5 text-xs text-texto-suave">{negocio.titulo}{negocio.arquiteto ? ` · ${negocio.arquiteto}` : ''}</p>
      <div className="mt-2 flex items-center justify-between gap-2 text-xs">
        <span className="font-medium tabular-nums">{valor === null ? 'Sem proposta' : brlCurto(valor)}</span>
        <span className="text-texto-suave">{negocio.vendedora}</span>
      </div>
      {alerta ? (
        <p className="mt-2 flex items-center gap-1 text-xs font-medium text-primaria">
          <TextoAlerta alerta={alerta} />
        </p>
      ) : (
        <p className="mt-2 text-xs text-texto-suave">Próximo contato {dataRelativa(negocio.proximoContato)}</p>
      )}
    </Link>
  );
}
