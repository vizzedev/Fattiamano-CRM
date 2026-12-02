/**
 * DMC:    FTT-30-20-00-400A
 * Título: Comercial › Negócio › Tela do negócio
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Botao, Etiqueta } from '@/components/ui';
import type { Perfil } from '@/features/10-acesso';
import { podeMoverPara } from '../../00-base/logic';
import type { Etapa } from '../../00-base/schemas';
import { irPara } from '../../00-base/acoes-agenda';
import { marcarPerdido } from '../../00-base/acoes-negocio';
import { useComercial } from '../../00-base/store';
import { BarraEtapas } from './BarraEtapas';
import { Historico } from './Historico';
import { ResumoLateral } from './ResumoLateral';

const MOTIVOS = ['Preço', 'Prazo', 'Fechou com concorrente', 'Desistiu da obra', 'Sem retorno'] as const;

export function TelaNegocio({ perfil }: { readonly perfil: Perfil }) {
  const { id } = useParams();
  const { negocios, clientes } = useComercial();
  const [aviso, setAviso] = useState('');
  const [perdendo, setPerdendo] = useState(false);
  const negocio = negocios.find((n) => n.id === id);
  if (!negocio) return <p className="text-texto-suave">Negócio não encontrado. <Link className="text-primaria underline" to="/comercial">Voltar ao funil</Link></p>;
  const cliente = clientes.find((c) => c.id === negocio.clienteId);

  function escolher(etapa: Etapa) {
    if (!negocio || etapa === negocio.etapa) return;
    const r = podeMoverPara(negocio, etapa);
    setAviso(r.ok ? '' : r.motivo);
    if (r.ok) irPara(negocio.id, etapa, perfil.nome);
  }

  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-4">
      <Link to="/comercial" className="flex items-center gap-1 text-sm text-texto-suave hover:text-texto"><ArrowLeft size={14} aria-hidden /> Funil</Link>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{cliente?.nome ?? negocio.titulo}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-texto-suave">
            <Etiqueta tom={negocio.tipo === 'planejados' ? 'primaria' : 'petroleo'}>{negocio.tipo === 'planejados' ? 'Planejados' : 'Móveis soltos'}</Etiqueta>
            {negocio.titulo}
            {negocio.situacao === 'perdido' ? <Etiqueta tom="erro">Perdido: {negocio.motivoPerda}</Etiqueta> : null}
          </p>
        </div>
        {negocio.situacao === 'aberto' ? <Botao variante="secundario" onClick={() => setPerdendo(!perdendo)}>Marcar como perdido</Botao> : null}
      </header>
      {perdendo ? (
        <div role="dialog" aria-label="Motivo da perda" className="flex flex-wrap items-center gap-2 rounded-lg border border-erro/30 bg-erro/5 p-3 text-sm">
          <span>Por que o negócio foi perdido?</span>
          {MOTIVOS.map((m) => <Botao key={m} variante="secundario" className="h-8" onClick={() => { marcarPerdido(negocio.id, m, perfil.nome); setPerdendo(false); }}>{m}</Botao>)}
        </div>
      ) : null}
      <BarraEtapas negocio={negocio} aoEscolher={escolher} />
      {aviso ? <p role="alert" className="rounded-lg bg-alerta/10 p-3 text-sm text-alerta">{aviso}</p> : null}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Historico negocio={negocio} autor={perfil.nome} />
        <ResumoLateral negocio={negocio} cliente={cliente} autor={perfil.nome} />
      </div>
    </section>
  );
}
