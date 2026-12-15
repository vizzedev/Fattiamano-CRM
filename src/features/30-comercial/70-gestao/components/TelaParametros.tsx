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
import { AvisoSoLeitura, SoLeitura } from '../../00-base/components/SoLeitura';
import { CAMPOS_PARAMETROS, CAMPOS_PRAZOS, GradeNumeros } from './CamposParametros';
import { ContasBancarias } from './ContasBancarias';
import { ResponsaveisEtapas } from './ResponsaveisEtapas';
import { TabelaCartao } from './TabelaCartao';

const CAMPOS_EMPRESA: readonly (readonly [keyof Empresa, string])[] = [
  ['razaoSocial', 'Razão social'], ['cnpj', 'CNPJ'], ['endereco', 'Endereço da sede (contrato)'], ['enderecoLoja', 'Endereço da loja (orçamento)'],
  ['cabecalho', 'Cabeçalho do contrato'], ['fabrica', 'Fábrica'], ['origemFabrica', 'Cidade da fábrica'], ['foro', 'Foro'], ['cidade', 'Cidade de assinatura'],
];

const ENDERECOS: ReadonlySet<keyof Empresa> = new Set<keyof Empresa>(['endereco', 'enderecoLoja', 'cabecalho']);

function erroDoParametro(chave: string, v: number): string {
  if (!Number.isFinite(v) || v < 0) return 'Use um número a partir de 0.';
  return chave === 'markup' && v < 1 ? 'O markup começa em 1 (preço igual ao custo).' : '';
}

function erroDoPrazo(_chave: string, v: number): string {
  return Number.isInteger(v) && v > 0 ? '' : 'Use dias inteiros, a partir de 1.';
}

function valido(c: Configuracao): boolean {
  return CAMPOS_PARAMETROS.every((f) => erroDoParametro(f.chave, c.parametros[f.chave]) === '') && CAMPOS_PRAZOS.every((f) => erroDoPrazo(f.chave, c.prazos[f.chave]) === '');
}

/** Restaurar o padrão pede confirmação e só vale depois de Salvar. */
function BotaoRestaurar({ restaurar }: { readonly restaurar: () => void }) {
  const [perguntar, setPerguntar] = useState(false);
  if (!perguntar) return <Botao variante="secundario" onClick={() => setPerguntar(true)}>Restaurar padrão</Botao>;
  return (
    <span role="group" aria-label="Confirmar restauração" className="flex flex-wrap items-center gap-2 rounded-2xl bg-alerta/10 px-3 py-1.5 text-sm">
      <span>Voltar preços, prazos e responsáveis ao padrão? Só vale ao salvar.</span>
      <Botao variante="secundario" className="h-8" onClick={() => setPerguntar(false)}>Cancelar</Botao>
      <Botao className="h-8" onClick={() => { restaurar(); setPerguntar(false); }}>Restaurar</Botao>
    </span>
  );
}

export function TelaParametros({ perfil }: { readonly perfil: Perfil }) {
  const { config } = useComercial();
  const [rascunho, setRascunho] = useState<Configuracao>(config);
  const [salvo, setSalvo] = useState(false);
  const mudar = (c: Configuracao) => { setRascunho(c); setSalvo(false); };
  const edita = perfil.papel === 'diretoria';
  const ok = valido(rascunho);
  return (
    <section className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="sr-only">Parâmetros da loja</h1>
        {edita ? null : <AvisoSoLeitura texto="Só a diretoria altera os parâmetros. Aqui você consulta os valores em uso." />}
        {edita ? <div className="ml-auto flex flex-wrap items-center gap-2">
          {salvo ? <span className="text-sm text-sucesso">Salvo.</span> : null}
          <BotaoRestaurar restaurar={() => mudar({ ...rascunho, parametros: CONFIGURACAO_EXEMPLO.parametros, prazos: CONFIGURACAO_EXEMPLO.prazos, responsaveis: CONFIGURACAO_EXEMPLO.responsaveis })} />
          <Botao disabled={!ok} onClick={() => { salvarConfiguracao(rascunho, perfil.nome); setSalvo(true); }}>Salvar</Botao>
        </div> : null}
      </header>
      {!ok ? <p role="alert" className="text-sm text-erro">Há campos com valor inválido (marcados em vermelho). Corrija para poder salvar.</p> : null}
      <SoLeitura editar={edita}>
      <Painel titulo="Preço, juros e comissões">
        <GradeNumeros campos={CAMPOS_PARAMETROS} valores={rascunho.parametros} padrao={CONFIGURACAO_EXEMPLO.parametros} aoMudar={(k, v) => mudar({ ...rascunho, parametros: { ...rascunho.parametros, [k]: v } })} erroDe={erroDoParametro} />
        <p className="mt-3 text-xs text-texto-suave">Alçadas de desconto: vendedora até 5%, gerente até 15%, acima disso diretoria.</p>
      </Painel>
      <TabelaCartao volumeMensal={rascunho.parametros.volumeCartaoMensal} />
      <Painel titulo="Prazos do contrato e do orçamento">
        <GradeNumeros campos={CAMPOS_PRAZOS} valores={rascunho.prazos} padrao={CONFIGURACAO_EXEMPLO.prazos} aoMudar={(k, v) => mudar({ ...rascunho, prazos: { ...rascunho.prazos, [k]: v } })} erroDe={erroDoPrazo} />
        <label className="mt-3 flex max-w-xs flex-col gap-1 text-xs text-texto-suave">Próximo número de contrato
          <input type="number" min={1} value={rascunho.proximoContrato} onChange={(e) => mudar({ ...rascunho, proximoContrato: Math.max(1, Math.round(Number(e.currentTarget.value))) })} className="h-10 clay-campo rounded-xl px-2 text-sm text-texto" />
        </label>
      </Painel>
      <Painel titulo="Visualização">
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={rascunho.vendedorVeTodoFunil !== false} onChange={(e) => mudar({ ...rascunho, vendedorVeTodoFunil: e.currentTarget.checked })} className="mt-0.5 h-4 w-4 shrink-0 accent-primaria" />
          <span>O vendedor vê o funil todo <span className="block text-xs text-texto-suave">Ele filtra "Só os meus" quando quiser e só altera os negócios dele. Desmarcado, cada vendedor vê só os próprios negócios.</span></span>
        </label>
      </Painel>
      <ResponsaveisEtapas valores={rascunho.responsaveis} aoMudar={(r) => mudar({ ...rascunho, responsaveis: r })} />
      <Painel titulo="Dados da empresa nos documentos">
        <div className="grid gap-3 sm:grid-cols-2">
          {CAMPOS_EMPRESA.map(([k, r]) => <div key={k} className={ENDERECOS.has(k) ? 'sm:col-span-2' : ''}><Campo rotulo={r} value={rascunho.empresa[k]} onChange={(e) => mudar({ ...rascunho, empresa: { ...rascunho.empresa, [k]: e.currentTarget.value } })} /></div>)}
        </div>
      </Painel>
      <ContasBancarias contas={config.contas} contaFabricaId={config.contaFabricaId} autor={perfil.nome} />
      </SoLeitura>
    </section>
  );
}
