/**
 * DMC:    FTT-30-00-30-400A
 * Título: Comercial › Rotas da área comercial
 * BREX:   FTT-00-00-00-022A
 *
 * Cada tela é um arquivo à parte, baixado ao abrir (e pré-carregado no ocioso).
 */
import { Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { criaLead, pode, type Perfil } from '@/features/10-acesso';
import { sobDemanda } from '@/lib/sobDemanda';
import { JanelaNovoLead } from './40-clientes/components/JanelaNovoLead';

/** Moldura do comercial (abas, banco e avisos): também à parte, para o login e o Início não baixarem o comercial. */
const LayoutComercial = sobDemanda(() => import('./00-base/components/LayoutComercial').then((m) => m.LayoutComercial), { animar: false });
const TelaAgenda = sobDemanda(() => import('./10-funil/components/TelaAgenda').then((m) => m.TelaAgenda));
const TelaFunil = sobDemanda(() => import('./10-funil/components/TelaFunil').then((m) => m.TelaFunil));
const TelaEtapa = sobDemanda(() => import('./10-funil/components/TelaEtapa').then((m) => m.TelaEtapa));
const PainelNegocio = sobDemanda(() => import('./10-funil/components/PainelNegocio').then((m) => m.PainelNegocio), { animar: false });
const TelaNegocio = sobDemanda(() => import('./20-negocio/components/TelaNegocio').then((m) => m.TelaNegocio));
const MesaNegociacao = sobDemanda(() => import('./30-negociacao/components/MesaNegociacao').then((m) => m.MesaNegociacao));
const TelaAprovacoes = sobDemanda(() => import('./30-negociacao/components/TelaAprovacoes').then((m) => m.TelaAprovacoes));
const FichaCliente = sobDemanda(() => import('./40-clientes/components/FichaCliente').then((m) => m.FichaCliente));
const NovoLead = sobDemanda(() => import('./40-clientes/components/NovoLead').then((m) => m.NovoLead));
const TelaClientes = sobDemanda(() => import('./40-clientes/components/TelaClientes').then((m) => m.TelaClientes));
const TelaProfissionais = sobDemanda(() => import('./50-cadastros/components/TelaProfissionais').then((m) => m.TelaProfissionais));
const TelaContrato = sobDemanda(() => import('./60-contrato/components/TelaContrato').then((m) => m.TelaContrato));
const TelaOrcamento = sobDemanda(() => import('./60-contrato/components/TelaOrcamento').then((m) => m.TelaOrcamento));
const TelaOrcamentos = sobDemanda(() => import('./60-contrato/components/TelaOrcamentos').then((m) => m.TelaOrcamentos));
const TelaAuditoria = sobDemanda(() => import('./70-gestao/components/TelaAuditoria').then((m) => m.TelaAuditoria));
const TelaComissoes = sobDemanda(() => import('./70-gestao/components/TelaComissoes').then((m) => m.TelaComissoes));
const TelaPaineis = sobDemanda(() => import('./70-gestao/components/TelaPaineis').then((m) => m.TelaPaineis));
const TelaParametros = sobDemanda(() => import('./70-gestao/components/TelaParametros').then((m) => m.TelaParametros));
const TelaProjetistas = sobDemanda(() => import('./70-gestao/components/TelaProjetistas').then((m) => m.TelaProjetistas));
const TelaRegras = sobDemanda(() => import('./70-gestao/components/TelaRegras').then((m) => m.TelaRegras));
const TelaRotina = sobDemanda(() => import('./70-gestao/components/TelaRotina').then((m) => m.TelaRotina));
const EditorModelo = sobDemanda(() => import('./80-fila/components/EditorModelo').then((m) => m.EditorModelo));
const EditorCores = sobDemanda(() => import('./90-promob/components/EditorCores').then((m) => m.EditorCores));
const TelaBriefing = sobDemanda(() => import('./80-fila/components/TelaBriefing').then((m) => m.TelaBriefing));
const TelaFila = sobDemanda(() => import('./80-fila/components/TelaFila').then((m) => m.TelaFila));

/** A rota só abre para quem pode ver o recurso (ou editar, quando a tela só serve para editar). */
function Exige({ perfil, recurso, editar = false, children }: { readonly perfil: Perfil; readonly recurso: string; readonly editar?: boolean; readonly children: ReactNode }) {
  if (pode(perfil, recurso, editar)) return <>{children}</>;
  return (
    <section className="clay mx-auto max-w-3xl rounded-3xl p-6">
      <h1 className="text-lg font-semibold">Sem permissão</h1>
      <p className="mt-1 text-sm text-texto-suave">Seu perfil não {editar ? 'pode usar' : 'vê'} esta tela. Se precisar, fale com a diretoria.</p>
    </section>
  );
}

export function RotasComercial({ perfil }: { readonly perfil: Perfil }) {
  return (
    <>
    {criaLead(perfil) ? <JanelaNovoLead perfil={perfil} /> : null}
    <Routes>
      <Route element={<LayoutComercial perfil={perfil} />}>
        <Route index element={<Exige perfil={perfil} recurso="funil"><TelaFunil perfil={perfil} /></Exige>} />
        <Route path="etapa/:etapa" element={<Exige perfil={perfil} recurso="funil"><TelaEtapa perfil={perfil} /></Exige>}>
          <Route path="negocio/:id" element={<PainelNegocio perfil={perfil} />} />
        </Route>
        <Route path="agenda" element={<Exige perfil={perfil} recurso="agenda"><TelaAgenda perfil={perfil} /></Exige>} />
        <Route path="negocios/:id" element={<Exige perfil={perfil} recurso="funil"><TelaNegocio perfil={perfil} /></Exige>} />
        <Route path="negocios/:id/proposta" element={<Exige perfil={perfil} recurso="mesa"><MesaNegociacao perfil={perfil} /></Exige>} />
        <Route path="aprovacoes" element={<Exige perfil={perfil} recurso="aprovacoes"><TelaAprovacoes perfil={perfil} /></Exige>} />
        <Route path="clientes" element={<Exige perfil={perfil} recurso="clientes"><TelaClientes perfil={perfil} /></Exige>} />
        <Route path="clientes/:id" element={<Exige perfil={perfil} recurso="clientes"><FichaCliente perfil={perfil} /></Exige>} />
        <Route path="novo-lead" element={criaLead(perfil) ? <NovoLead perfil={perfil} /> : <Navigate to="/comercial" replace />} />
        <Route path="negocios/:id/contrato" element={<Exige perfil={perfil} recurso="orcamentos"><TelaContrato perfil={perfil} /></Exige>} />
        <Route path="negocios/:id/orcamento" element={<Exige perfil={perfil} recurso="orcamentos"><TelaOrcamento perfil={perfil} /></Exige>} />
        <Route path="orcamentos" element={<Exige perfil={perfil} recurso="orcamentos"><TelaOrcamentos perfil={perfil} /></Exige>} />
        <Route path="profissionais" element={<Exige perfil={perfil} recurso="especificadores"><TelaProfissionais perfil={perfil} /></Exige>} />
        <Route path="projetistas" element={<Exige perfil={perfil} recurso="agenda"><TelaProjetistas /></Exige>} />
        <Route path="historico" element={<Exige perfil={perfil} recurso="gestao"><TelaAuditoria /></Exige>} />
        <Route path="comissoes" element={<Exige perfil={perfil} recurso="gestao"><TelaComissoes /></Exige>} />
        <Route path="fila" element={<Exige perfil={perfil} recurso="fila"><TelaFila perfil={perfil} /></Exige>} />
        <Route path="modelo-briefing" element={<Exige perfil={perfil} recurso="modelo_briefing"><EditorModelo perfil={perfil} /></Exige>} />
        <Route path="cores" element={<Exige perfil={perfil} recurso="cores"><EditorCores perfil={perfil} /></Exige>} />
        <Route path="negocios/:id/briefing" element={<Exige perfil={perfil} recurso="briefing"><TelaBriefing perfil={perfil} /></Exige>} />
        <Route path="rotina" element={<Exige perfil={perfil} recurso="rotina"><TelaRotina perfil={perfil} /></Exige>} />
        <Route path="paineis" element={<Exige perfil={perfil} recurso="gestao"><TelaPaineis /></Exige>} />
        <Route path="regras" element={<Exige perfil={perfil} recurso="parametros"><TelaRegras /></Exige>} />
        <Route path="parametros" element={<Exige perfil={perfil} recurso="parametros"><TelaParametros perfil={perfil} /></Exige>} />
      </Route>
    </Routes>
    </>
  );
}
