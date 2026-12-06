/**
 * DMC:    FTT-30-40-50-400A
 * Título: Comercial › Clientes › Campos do endereço em partes, com busca pelo CEP
 * BREX:   FTT-00-00-00-022A
 */
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Campo } from '@/components/ui';
import { useMascara } from '@/lib/useMascara';
import type { EnderecoPartes } from '../../00-base/schemas';
import { buscarCep, type ResultadoCep } from '../cep';
import { cepCompleto, mascararCep, UFS, type ErroEndereco } from '../endereco';

type Busca = 'parada' | 'buscando' | 'achou' | 'nao_achou' | 'falhou';

const TEXTO_BUSCA: Readonly<Record<Busca, string>> = {
  parada: 'Digite o CEP e a rua, o bairro e a cidade se preenchem sozinhos.',
  buscando: 'Buscando o CEP…',
  achou: 'Endereço encontrado. Confira e complete o número.',
  nao_achou: 'CEP não encontrado. Preencha à mão.',
  falhou: 'Não deu para consultar o CEP agora. Preencha à mão.',
};

interface Props {
  readonly titulo: string;
  readonly valor: EnderecoPartes;
  readonly aoMudar: (valor: EnderecoPartes) => void;
  readonly erros?: ErroEndereco | undefined;
  /** Texto do cadastro antigo, ainda não separado em partes. */
  readonly textoAntigo?: string | undefined;
}

/** Consulta o CEP quando ele fica completo; devolve o estado da busca. */
function useBuscaCep(valor: EnderecoPartes, aoMudar: (v: EnderecoPartes) => void, aoAchar: () => void): Busca {
  // CEP que já veio do cadastro não é consultado de novo ao abrir.
  const [inicial] = useState(cepCompleto(valor.cep) ? valor.cep : '');
  const [ultimo, setUltimo] = useState(inicial);
  const [resposta, setResposta] = useState<{ readonly cep: string; readonly busca: Busca }>({ cep: inicial, busca: 'parada' });
  // O que a pessoa já escreveu não é apagado quando o serviço não sabe (CEP de cidade inteira vem sem rua).
  const preencher = useEffectEvent((r: NonNullable<ResultadoCep>) => {
    aoMudar({ ...valor, logradouro: r.logradouro || valor.logradouro, bairro: r.bairro || valor.bairro, cidade: r.cidade, uf: r.uf });
    aoAchar();
  });
  if (cepCompleto(valor.cep) && valor.cep !== ultimo) setUltimo(valor.cep);
  useEffect(() => {
    if (ultimo === inicial) return undefined;
    const parar = new AbortController();
    buscarCep(ultimo, parar.signal)
      .then((r) => {
        if (r) preencher(r);
        setResposta({ cep: ultimo, busca: r ? 'achou' : 'nao_achou' });
      })
      .catch(() => { if (!parar.signal.aborted) setResposta({ cep: ultimo, busca: 'falhou' }); });
    return () => parar.abort();
  }, [ultimo, inicial]);
  return resposta.cep === ultimo ? resposta.busca : 'buscando';
}

export function CamposEndereco({ titulo, valor, aoMudar, erros = {}, textoAntigo = '' }: Props) {
  const numero = useRef<HTMLInputElement>(null);
  const busca = useBuscaCep(valor, aoMudar, () => numero.current?.focus());
  const mudar = (k: keyof EnderecoPartes, v: string) => aoMudar({ ...valor, [k]: v });
  const { valor: cepNoCampo, registrar, onChange } = useMascara(mascararCep, valor.cep, (t) => mudar('cep', t));
  return (
    <fieldset className="flex flex-col gap-3 rounded-2xl border border-borda/70 p-3 sm:p-4">
      <legend className="px-1 text-sm font-medium">{titulo}</legend>
      {textoAntigo ? (
        <p className="rounded-xl bg-fundo px-3 py-2 text-xs text-texto-suave">
          <span className="font-medium text-texto">Como está hoje:</span> {textoAntigo}
          <br />Preencha os campos abaixo para separar. Se deixar em branco, o endereço de hoje continua valendo.
        </p>
      ) : null}
      <div className="@container">
      <div className="grid grid-cols-6 gap-x-2 gap-y-3">
        <div className="col-span-6 @md:col-span-2">
          <Campo rotulo="CEP" inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" erro={erros.cep} ref={registrar} value={cepNoCampo} onChange={onChange} />
        </div>
        <div className="col-span-6 @md:col-span-4">
          <Campo rotulo="Rua / avenida" autoComplete="address-line1" value={valor.logradouro} erro={erros.logradouro} onChange={(e) => mudar('logradouro', e.currentTarget.value)} />
        </div>
        <p role="status" aria-live="polite" className={`col-span-6 -mt-1 text-xs ${busca === 'falhou' || busca === 'nao_achou' ? 'text-alerta' : 'text-texto-suave'}`}>{TEXTO_BUSCA[busca]}</p>
        <div className="col-span-2">
          <Campo ref={numero} rotulo="Número" inputMode="text" value={valor.numero} erro={erros.numero} placeholder="123" onChange={(e) => mudar('numero', e.currentTarget.value)} />
        </div>
        <div className="col-span-4">
          <Campo rotulo="Complemento" autoComplete="address-line2" value={valor.complemento} placeholder="Apto, bloco, lote" onChange={(e) => mudar('complemento', e.currentTarget.value)} />
        </div>
        <div className="col-span-6 @md:col-span-3">
          <Campo rotulo="Bairro" value={valor.bairro} onChange={(e) => mudar('bairro', e.currentTarget.value)} />
        </div>
        <div className="col-span-4 @md:col-span-2">
          <Campo rotulo="Cidade" autoComplete="address-level2" value={valor.cidade} erro={erros.cidade} onChange={(e) => mudar('cidade', e.currentTarget.value)} />
        </div>
        <label className="col-span-2 flex flex-col gap-1.5 text-sm font-medium @md:col-span-1">
          UF
          <select value={valor.uf} aria-invalid={erros.uf ? true : undefined} onChange={(e) => mudar('uf', e.currentTarget.value)}
            className={`h-11 clay-campo rounded-2xl px-2 text-sm font-normal ${erros.uf ? 'border-erro' : ''}`}>
            <option value="">–</option>
            {UFS.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </label>
      </div>
      </div>
    </fieldset>
  );
}
