/**
 * DMC:    FTT-30-60-20-400A
 * Título: Comercial › Contrato › Documento do contrato e Anexo 01 (impressão)
 * BREX:   FTT-00-00-00-022A
 */
import { brl } from '@/lib/formato';
import type { Cliente, Empresa, Negocio } from '../../00-base/schemas';
import type { ItemMemorial } from '../logic';
import { GARANTIA, NOTA_GARANTIA, type Secao } from '../modelo';
import { TextoRico } from './TextoRico';

interface Props {
  readonly numero: string;
  readonly dataExtenso: string;
  readonly secoes: readonly Secao[];
  readonly memorial: readonly ItemMemorial[];
  readonly negociado: number;
  readonly negocio: Negocio;
  readonly cliente: Cliente;
  readonly empresa: Empresa;
  /** Termo aditivo: número do contrato original. */
  readonly aditivoDe?: string | undefined;
}

function TabelaGarantia() {
  return (
    <div className="sem-quebra my-3">
      <table className="w-full border-collapse text-[12px] [overflow-wrap:anywhere]">
        <thead><tr>{['Item', 'Garantia Legal', 'Tempo total de Garantia', 'Responsabilidade'].map((h) => <th key={h} className="border border-zinc-400 px-2 py-1 text-left">{h}</th>)}</tr></thead>
        <tbody>{GARANTIA.map((l) => <tr key={l[0]}>{l.map((c, i) => <td key={i} className={`border border-zinc-400 px-2 py-0.5 ${i > 0 ? 'text-center' : ''}`}>{c}</td>)}</tr>)}</tbody>
      </table>
      <p className="mt-1 text-[11px] italic">{NOTA_GARANTIA}</p>
    </div>
  );
}

function Assinaturas({ cliente, empresa, negocio }: { readonly cliente: Cliente; readonly empresa: Empresa; readonly negocio: Negocio }) {
  const bloco = (nome: string, linhas: readonly string[]) => (
    <div className="border-t border-zinc-800 pt-1 text-center text-[11px]"><p className="font-semibold uppercase">{nome}</p>{linhas.map((l) => <p key={l}>{l}</p>)}</div>
  );
  return (
    <div className="sem-quebra mt-12 grid grid-cols-2 gap-10">
      {bloco(cliente.nome, [`${cliente.tipoPessoa === 'pf' ? 'CPF' : 'CNPJ'}: ${cliente.documento}`, 'COMPRADOR(A)'])}
      {bloco(empresa.razaoSocial, [`CNPJ ${empresa.cnpj}`, `Vendedora: ${negocio.vendedora}`])}
      <p className="mt-8 border-t border-zinc-800 pt-1 text-[11px]">Testemunha 1:<br />Nome / CPF:</p>
      <p className="mt-8 border-t border-zinc-800 pt-1 text-[11px]">Testemunha 2:<br />Nome / CPF:</p>
    </div>
  );
}

function Anexo({ numero, cliente, negocio, memorial, negociado }: Pick<Props, 'numero' | 'cliente' | 'negocio' | 'memorial' | 'negociado'>) {
  return (
    <section className="quebra-pagina mt-10">
      <header className="flex items-end justify-between border-t-2 border-zinc-900 pt-3">
        <div>
          <h2 className="text-sm font-bold">ANEXO 01 — MEMORIAL DESCRITIVO DOS {negocio.tipo === 'soltos' ? 'ITENS' : 'AMBIENTES'} CONTRATADOS</h2>
          <p className="text-[11px] text-zinc-600">Contrato {numero} | Cliente: {cliente.nome.toUpperCase()} | Projetista: {negocio.projetista || '—'}</p>
        </div>
        <p className="text-right text-[11px]">{negocio.tipo === 'soltos' ? 'Valor base dos itens' : 'Valor base dos ambientes'}<br /><strong className="text-sm">{brl(negociado)}</strong></p>
      </header>
      {memorial.map(({ ambiente: a, valor }) => (
        <div key={a.id} className="sem-quebra mt-3 rounded border border-zinc-300 p-3 text-[11.5px]">
          <p className="mb-1 flex justify-between font-bold"><span>{a.nome}</span><span>{brl(valor)}</span></p>
          {([['Cor / Acabamento', a.cor], ['Puxadores', a.puxador], ['Ferragens', a.ferragem], ['Observações / Itens', a.observacao]] as const)
            .filter(([, v]) => v.trim() !== '' && v.trim() !== '-')
            .map(([k, v]) => <p key={k}><strong>{k}:</strong> {v}</p>)}
        </div>
      ))}
    </section>
  );
}

function TituloDocumento({ numero, aditivoDe, soltos }: { readonly numero: string; readonly aditivoDe: string | undefined; readonly soltos: boolean }) {
  if (aditivoDe) {
    return (
      <>
        <h1 className="mt-1 text-lg font-bold">TERMO ADITIVO: {numero}</h1>
        <p className="text-xs font-semibold">ADITIVO AO CONTRATO DE COMPRA E VENDA Nº {aditivoDe}</p>
      </>
    );
  }
  return (
    <>
      <h1 className="mt-1 text-lg font-bold">CONTRATO: {numero}</h1>
      <p className="text-xs font-semibold">CONTRATO DE COMPRA E VENDA{soltos ? ' — MÓVEIS SOLTOS' : ''}</p>
    </>
  );
}

/** Logo no alto de cada página do contrato. */
function CabecalhoMarca({ numero }: { readonly numero: string }) {
  return (
    <div className="mb-5 flex items-center justify-between gap-4 border-b border-zinc-300 pb-2">
      <img src="/marca/logo-terracota.png" alt="Fattiamano" className="h-6 w-auto" />
      <span className="text-[10px] tracking-widest text-zinc-500 uppercase">Contrato {numero}</span>
    </div>
  );
}

/** Logo e dados da empresa no pé de cada página. */
function RodapeMarca({ numero, empresa }: { readonly numero: string; readonly empresa: Empresa }) {
  return (
    <div className="mt-6 flex items-center justify-between gap-4 border-t border-zinc-300 pt-2 text-[9.5px] text-zinc-500">
      <img src="/marca/simbolo.png" alt="" className="h-5 w-auto" />
      <span className="min-w-0 text-right">{empresa.razaoSocial} · CNPJ {empresa.cnpj} · Contrato {numero}</span>
    </div>
  );
}

export function DocumentoContrato(props: Props) {
  const { numero, dataExtenso, secoes, cliente, empresa, negocio } = props;
  return (
    <article className="tema-claro area-impressao mx-auto w-full max-w-[210mm] rounded-xl border border-borda bg-white p-4 break-words sm:p-8 text-[12.5px] leading-relaxed text-zinc-900 md:p-12">
      {/* Cabeçalho e rodapé numa tabela: na impressão, o navegador repete thead e tfoot em todas as páginas. */}
      <table className="w-full border-collapse">
        <thead><tr><td className="p-0"><CabecalhoMarca numero={numero} /></td></tr></thead>
        <tfoot><tr><td className="p-0"><RodapeMarca numero={numero} empresa={empresa} /></td></tr></tfoot>
        <tbody><tr><td className="p-0 align-top">
      <header className="mb-6 border-b-2 border-zinc-900 pb-3 text-center">
        <p className="text-xs font-semibold tracking-widest">{empresa.cabecalho}</p>
        <TituloDocumento numero={numero} aditivoDe={props.aditivoDe} soltos={negocio.tipo === 'soltos'} />
      </header>
      {secoes.map((s) => (
        <section key={s.titulo} className="mt-4">
          <h2 className="mb-2 font-bold">{s.titulo}:</h2>
          {s.clausulas.map((c) => (
            <div key={c.numero} className="mb-2 text-justify">
              <p><strong>{c.numero}</strong> - <TextoRico texto={c.texto} /></p>
              {c.itens ? <ul className="mt-1 ml-5">{c.itens.map((i) => <li key={i}><TextoRico texto={i} /></li>)}</ul> : null}
              {c.numero === '7.3' ? <TabelaGarantia /> : null}
            </div>
          ))}
        </section>
      ))}
      <p className="mt-6">{empresa.cidade}, {dataExtenso}.</p>
      <Assinaturas cliente={cliente} empresa={empresa} negocio={negocio} />
      <Anexo {...props} />
        </td></tr></tbody>
      </table>
    </article>
  );
}
