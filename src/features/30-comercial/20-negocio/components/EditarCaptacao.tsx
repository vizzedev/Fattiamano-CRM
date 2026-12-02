/**
 * DMC:    FTT-30-20-40-400A
 * Título: Comercial › Negócio › Alterar quem trouxe o contato
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Botao } from '@/components/ui';
import { definirCaptacao } from '../../00-base/acoes-negocio';
import type { Negocio } from '../../00-base/schemas';
import { useComercial } from '../../00-base/store';
import { SeletorCaptacao, type ValorCaptacao } from '../../40-clientes/components/SeletorCaptacao';

export function EditarCaptacao({ negocio, autor, aoTerminar }: { readonly negocio: Negocio; readonly autor: string; readonly aoTerminar: () => void }) {
  const { profissionais } = useComercial();
  const [valor, setValor] = useState<ValorCaptacao>({ captacaoTipo: negocio.captacaoTipo, captacao: negocio.captacao, arquiteto: negocio.arquiteto });
  return (
    <div className="flex flex-col gap-3">
      <SeletorCaptacao valor={valor} profissionais={profissionais} vendedora={negocio.vendedora} aoMudar={setValor} />
      <div className="flex gap-2">
        <Botao onClick={() => { definirCaptacao(negocio.id, autor, valor); aoTerminar(); }}>Salvar</Botao>
        <Botao variante="secundario" onClick={aoTerminar}>Cancelar</Botao>
      </div>
    </div>
  );
}
