/**
 * DMC:    FTT-30-70-00-400A
 * Título: Comercial › Gestão › Parâmetros, prazos e empresa (diretoria)
 * BREX:   FTT-00-00-00-022A
 */
import { useState } from 'react';
import { Botao, Campo, Painel } from '@/components/ui';
import type { Perfil } from '@/features/10-acesso';
import { salvarConfiguracao } from '../../00-base/acoes-cadastro';
import { CONFIGURACAO_EXEMPLO } from '../../00-base/exemplos';
import type { Configuracao, Empresa } from '../../00-base/schemas';
import { useComercial } from '../../00-base/store';
import { CAMPOS_PARAMETROS, CAMPOS_PRAZOS, GradeNumeros } from './CamposParametros';
import { ContasBancarias } from './ContasBancarias';
import { ResponsaveisEtapas } from './ResponsaveisEtapas';
import { TabelaCartao } from './TabelaCartao';

const CAMPOS_EMPRESA: readonly (readonly [keyof Empresa, string])[] = [
  ['razaoSocial', 'Razão social'], ['cnpj', 'CNPJ'], ['endereco', 'Endereço da sede (contrato)'], ['enderecoLoja', 'Endereço da loja (orçamento)'],
  ['cabecalho', 'Cabeçalho do contrato'], ['fabrica', 'Fábrica'], ['origemFabrica', 'Cidade da fábrica'], ['foro', 'Foro'], ['cidade', 'Cidade de assinatura'],
];

function valido(c: Configuracao): boolean {
  const p = c.parametros;
  return p.markup >= 1 && Object.values(p).every((v) => Number.isFinite(v) && v >= 0) && Object.values(c.prazos).every((v) => Number.isInteger(v) && v > 0);
}

export function TelaParametros({ perfil }: { readonly perfil: Perfil }) {
  const { config } = useComercial();
  const [rascunho, setRascunho] = useState<Configuracao>(config);
  const [salvo, setSalvo] = useState(false);
  const mudar = (c: Configuracao) => { setRascunho(c); setSalvo(false); };
  if (perfil.papel !== 'diretoria') return <p className="text-texto-suave">Só a diretoria altera os parâmetros.</p>;
  const ok = valido(rascunho);
  return (
    <section className="mx-auto flex max-w-5xl flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Parâmetros da loja</h1>
        <div className="flex items-center gap-2">
          {salvo ? <span className="text-sm text-sucesso">Salvo.</span> : null}
          <Botao variante="secundario" onClick={() => mudar({ ...rascunho, parametros: CONFIGURACAO_EXEMPLO.parametros, prazos: CONFIGURACAO_EXEMPLO.prazos, responsaveis: CONFIGURACAO_EXEMPLO.responsaveis })}>Restaurar padrão</Botao>
          <Botao disabled={!ok} onClick={() => { salvarConfiguracao(rascunho, perfil.nome); setSalvo(true); }}>Salvar</Botao>
        </div>
      </header>
      {!ok ? <p role="alert" className="text-sm text-erro">Confira os valores: markup a partir de 1 e prazos em dias inteiros.</p> : null}
      <Painel titulo="Preço, juros e comissões">
        <GradeNumeros campos={CAMPOS_PARAMETROS} valores={rascunho.parametros} padrao={CONFIGURACAO_EXEMPLO.parametros} aoMudar={(k, v) => mudar({ ...rascunho, parametros: { ...rascunho.parametros, [k]: v } })} />
        <p className="mt-3 text-xs text-texto-suave">Alçadas de desconto: vendedora até 5%, gerente até 15%, acima disso diretoria.</p>
      </Painel>
      <TabelaCartao volumeMensal={rascunho.parametros.volumeCartaoMensal} />
      <Painel titulo="Prazos do contrato e do orçamento">
        <GradeNumeros campos={CAMPOS_PRAZOS} valores={rascunho.prazos} padrao={CONFIGURACAO_EXEMPLO.prazos} aoMudar={(k, v) => mudar({ ...rascunho, prazos: { ...rascunho.prazos, [k]: v } })} />
        <label className="mt-3 flex max-w-xs flex-col gap-1 text-xs text-texto-suave">Próximo número de contrato
          <input type="number" min={1} value={rascunho.proximoContrato} onChange={(e) => mudar({ ...rascunho, proximoContrato: Math.max(1, Math.round(Number(e.currentTarget.value))) })} className="h-10 rounded-lg border border-borda bg-superficie px-2 text-sm text-texto" />
        </label>
      </Painel>
      <ResponsaveisEtapas valores={rascunho.responsaveis} aoMudar={(r) => mudar({ ...rascunho, responsaveis: r })} />
      <Painel titulo="Dados da empresa nos documentos">
        <div className="grid gap-3 sm:grid-cols-2">
          {CAMPOS_EMPRESA.map(([k, r]) => <Campo key={k} rotulo={r} value={rascunho.empresa[k]} onChange={(e) => mudar({ ...rascunho, empresa: { ...rascunho.empresa, [k]: e.currentTarget.value } })} />)}
        </div>
      </Painel>
      <ContasBancarias contas={config.contas} contaFabricaId={config.contaFabricaId} autor={perfil.nome} />
    </section>
  );
}
