/**
 * DMC:    FTT-30-30-20-400A
 * Título: Comercial › Negociação › Ambientes e importação do PROMOB
 * BREX:   FTT-00-00-00-022A
 */
import { useState, type ChangeEvent } from 'react';
import { FolderUp } from 'lucide-react';
import { Painel } from '@/components/ui';
import { brl } from '@/lib/formato';
import type { Negocio } from '../../00-base/schemas';
import { alternarAmbiente, trocarAmbientes } from '../../00-base/acoes-negocio';
import { PARAMETROS_PADRAO } from '../logic';
import { lerPastaPromob } from '../promob';

const PASTA = { webkitdirectory: '', directory: '' };

function BotaoImportar({ negocio, autor }: { readonly negocio: Negocio; readonly autor: string }) {
  const [erro, setErro] = useState('');
  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    const arquivos = [...(e.currentTarget.files ?? [])];
    if (arquivos.length === 0) return;
    try {
      const r = await lerPastaPromob(arquivos);
      if (r.ambientes.length === 0) { setErro('Nenhum ambiente encontrado. Escolha a pasta que tem as subpastas dados, descrição e detalhes.'); return; }
      setErro('');
      trocarAmbientes(negocio.id, r.ambientes, autor);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível ler a pasta.');
    }
  }
  return (
    <div className="flex flex-col items-end gap-1">
      <label className="flex h-8 cursor-pointer whitespace-nowrap items-center gap-1.5 rounded-2xl border border-borda/70 px-3 text-sm font-medium hover:bg-fundo">
        <FolderUp size={15} aria-hidden /> Importar PROMOB
        <input type="file" multiple className="sr-only" {...PASTA} onChange={(e) => void escolher(e)} />
      </label>
      {erro ? <p role="alert" className="max-w-xs text-right text-xs text-erro">{erro}</p> : null}
    </div>
  );
}

export function ListaAmbientes({ negocio, autor }: { readonly negocio: Negocio; readonly autor: string }) {
  return (
    <Painel titulo={negocio.versaoProjeto > 0 ? `Ambientes · R${negocio.versaoProjeto}` : 'Ambientes'} acao={<BotaoImportar negocio={negocio} autor={autor} />}>
      {negocio.ambientes.length === 0 ? <p className="text-sm text-texto-suave">Importe a pasta exportada do PROMOB para montar a proposta.</p> : null}
      <ul className="divide-y divide-borda">
        {negocio.ambientes.map((a) => (
          <li key={a.id} className={`flex items-center gap-3 py-2.5 ${a.ativo ? '' : 'opacity-50'}`}>
            <input type="checkbox" checked={a.ativo} onChange={() => alternarAmbiente(negocio.id, a.id)} aria-label={`Incluir ${a.nome}`} className="h-4 w-4 accent-primaria" />
            <div className="min-w-0 flex-1">
              <p className={`text-sm font-medium ${a.ativo ? '' : 'line-through'}`}>{a.nome}</p>
              <p className="truncate text-xs text-texto-suave">{[a.cor, a.puxador, a.ferragem].filter(Boolean).join(' · ') || 'Sem descrição'}</p>
            </div>
            <span className="text-sm tabular-nums">{brl(a.custoFabrica * PARAMETROS_PADRAO.markup)}</span>
          </li>
        ))}
      </ul>
    </Painel>
  );
}
