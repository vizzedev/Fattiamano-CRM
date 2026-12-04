/**
 * DMC:    FTT-30-70-20-400A
 * Título: Comercial › Gestão › Contas bancárias do contrato
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { Botao, Campo, CampoDocumento, Painel } from '@/components/ui';
import { textoDoCampo } from '@/lib/formulario';
import { adicionarConta, removerConta } from '../../00-base/acoes-cadastro';
import type { ContaBancaria } from '../../00-base/schemas';

const CAMPOS = [['apelido', 'Apelido (ex.: Fábrica)'], ['banco', 'Banco (código e nome)'], ['agencia', 'Agência'], ['conta', 'Conta'], ['titular', 'Titular'], ['documento', 'CPF/CNPJ do titular']] as const;

export function ContasBancarias({ contas, contaFabricaId, autor }: { readonly contas: readonly ContaBancaria[]; readonly contaFabricaId: string; readonly autor: string }) {
  const [novo, setNovo] = useState(0);
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const [apelido, banco, agencia, conta, titular, documento] = CAMPOS.map(([k]) => textoDoCampo(f, k));
    if (!apelido || !banco || !conta) return;
    adicionarConta({ apelido, banco, agencia: agencia ?? '', conta, titular: titular ?? '', documento: documento ?? '' }, autor);
    setNovo((n) => n + 1);
  }
  return (
    <Painel titulo="Contas bancárias do contrato">
      <ul className="mb-4 divide-y divide-borda">
        {contas.map((c) => (
          <li key={c.id} className="flex items-center gap-3 py-2 text-sm">
            <div className="flex-1"><p className="font-medium">{c.apelido}{c.id === contaFabricaId ? ' · padrão da entrada' : ''}</p><p className="text-xs text-texto-suave">{c.banco} · ag. {c.agencia} · cc {c.conta} · {c.titular}</p></div>
            {c.id === contaFabricaId ? null : <Botao variante="fantasma" className="h-8" aria-label={`Remover ${c.apelido}`} onClick={() => removerConta(c.id, autor)}><Trash2 size={14} aria-hidden /></Botao>}
          </li>
        ))}
      </ul>
      <form key={novo} onSubmit={enviar} className="grid gap-3 sm:grid-cols-3">
        {CAMPOS.map(([k, r]) => (k === 'documento' ? <CampoDocumento key={k} rotulo={r} name={k} /> : <Campo key={k} rotulo={r} name={k} />))}
        <Botao type="submit" variante="secundario" className="sm:col-span-3 sm:justify-self-start">+ Cadastrar conta</Botao>
      </form>
    </Painel>
  );
}
