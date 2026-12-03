/**
 * DMC:    FTT-30-20-40-400A
 * Título: Comercial › Negócio › Editar as pessoas do negócio (quem trouxe, arquiteto e RT, vendedor(a), projetista, próximo contato)
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type ReactNode } from 'react';
import { Botao } from '@/components/ui';
import { definirPessoas } from '../../00-base/acoes-negocio';
import type { Negocio, TipoProfissional } from '../../00-base/schemas';
import { hoje, useComercial } from '../../00-base/store';
import { SeletorCaptacao, type ValorCaptacao } from '../../40-clientes/components/SeletorCaptacao';

const CAMPO = 'h-10 w-full clay-campo rounded-xl px-3 text-sm font-normal';
const MAX_RT = 30;

function Rotulo({ texto, children }: { readonly texto: string; readonly children: ReactNode }) {
  return <label className="flex flex-col gap-1 text-sm font-medium">{texto}{children}</label>;
}

export function EditarCaptacao({ negocio, autor, aoTerminar }: { readonly negocio: Negocio; readonly autor: string; readonly aoTerminar: () => void }) {
  const { profissionais } = useComercial();
  const [captacao, setCaptacao] = useState<ValorCaptacao>({ captacaoTipo: negocio.captacaoTipo, captacao: negocio.captacao, arquiteto: negocio.arquiteto });
  const [vendedora, setVendedora] = useState(negocio.vendedora);
  const [projetista, setProjetista] = useState(negocio.projetista);
  const [rt, setRt] = useState(String(negocio.rtPct));
  const [proximo, setProximo] = useState(negocio.proximoContato);
  const [erro, setErro] = useState('');
  const nomes = (tipo: TipoProfissional, atual: string) => [...new Set([atual, ...profissionais.filter((p) => p.ativo && p.tipo === tipo).map((p) => p.nome)].filter(Boolean))];

  function salvar() {
    const rtPct = Number(rt.replace(',', '.'));
    if (captacao.arquiteto && !(rtPct >= 0 && rtPct <= MAX_RT)) { setErro(`A RT vai de 0 a ${MAX_RT}%.`); return; }
    if (proximo !== negocio.proximoContato && proximo < hoje()) { setErro('O próximo contato precisa ser hoje ou depois.'); return; }
    definirPessoas(negocio.id, autor, { ...captacao, vendedora, projetista, rtPct: captacao.arquiteto ? rtPct : negocio.rtPct, proximoContato: proximo || negocio.proximoContato });
    aoTerminar();
  }

  return (
    <div className="flex flex-col gap-3">
      <Rotulo texto="Vendedor(a)">
        <select value={vendedora} onChange={(e) => setVendedora(e.currentTarget.value)} className={CAMPO}>
          {nomes('vendedora', negocio.vendedora).map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </Rotulo>
      {negocio.tipo === 'planejados' ? (
        <Rotulo texto="Projetista">
          <select value={projetista} onChange={(e) => setProjetista(e.currentTarget.value)} className={CAMPO}>
            <option value="">Sem projetista ainda</option>
            {nomes('projetista', negocio.projetista).map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </Rotulo>
      ) : null}
      <SeletorCaptacao valor={captacao} profissionais={profissionais} vendedora={vendedora} aoMudar={setCaptacao} />
      {captacao.arquiteto ? (
        <Rotulo texto={`RT de ${captacao.arquiteto} (%)`}>
          <input type="number" min={0} max={MAX_RT} step={0.5} value={rt} onChange={(e) => { setErro(''); setRt(e.currentTarget.value); }} disabled={negocio.contrato !== undefined} className={`${CAMPO} tabular-nums`} />
        </Rotulo>
      ) : null}
      <Rotulo texto="Próximo contato">
        <input type="date" min={hoje()} value={proximo} onChange={(e) => { setErro(''); setProximo(e.currentTarget.value); }} className={CAMPO} />
      </Rotulo>
      {erro ? <p role="alert" className="text-xs text-erro">{erro}</p> : null}
      <div className="flex gap-2">
        <Botao onClick={salvar}>Salvar</Botao>
        <Botao variante="secundario" onClick={aoTerminar}>Cancelar</Botao>
      </div>
    </div>
  );
}
