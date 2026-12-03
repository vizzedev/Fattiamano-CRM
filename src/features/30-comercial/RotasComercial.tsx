/**
 * DMC:    FTT-30-00-30-400A
 * Título: Comercial › Rotas da área comercial
 * BREX:   FTT-00-00-00-022A
 */
import { Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { pode, type Perfil } from '@/features/10-acesso';
import { LayoutComercial } from './00-base/components/LayoutComercial';
import { TelaAgenda } from './10-funil/components/TelaAgenda';
import { TelaFunil } from './10-funil/components/TelaFunil';
import { TelaNegocio } from './20-negocio/components/TelaNegocio';
import { MesaNegociacao } from './30-negociacao/components/MesaNegociacao';
import { TelaAprovacoes } from './30-negociacao/components/TelaAprovacoes';
import { FichaCliente } from './40-clientes/components/FichaCliente';
import { NovoLead } from './40-clientes/components/NovoLead';
import { TelaClientes } from './40-clientes/components/TelaClientes';
import { TelaProfissionais } from './50-cadastros/components/TelaProfissionais';
import { TelaContrato } from './60-contrato/components/TelaContrato';
import { TelaOrcamento } from './60-contrato/components/TelaOrcamento';
import { TelaOrcamentos } from './60-contrato/components/TelaOrcamentos';
import { TelaAuditoria } from './70-gestao/components/TelaAuditoria';
import { TelaComissoes } from './70-gestao/components/TelaComissoes';
import { TelaPaineis } from './70-gestao/components/TelaPaineis';
import { TelaParametros } from './70-gestao/components/TelaParametros';
import { TelaProjetistas } from './70-gestao/components/TelaProjetistas';
import { TelaRegras } from './70-gestao/components/TelaRegras';
import { TelaRotina } from './70-gestao/components/TelaRotina';
import { EditorModelo } from './80-fila/components/EditorModelo';
import { TelaBriefing } from './80-fila/components/TelaBriefing';
import { TelaFila } from './80-fila/components/TelaFila';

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
    <Routes>
      <Route element={<LayoutComercial perfil={perfil} />}>
        <Route index element={<Exige perfil={perfil} recurso="funil"><TelaFunil perfil={perfil} /></Exige>} />
        <Route path="agenda" element={<Exige perfil={perfil} recurso="agenda"><TelaAgenda perfil={perfil} /></Exige>} />
        <Route path="negocios/:id" element={<Exige perfil={perfil} recurso="funil"><TelaNegocio perfil={perfil} /></Exige>} />
        <Route path="negocios/:id/proposta" element={<Exige perfil={perfil} recurso="mesa"><MesaNegociacao perfil={perfil} /></Exige>} />
        <Route path="aprovacoes" element={<Exige perfil={perfil} recurso="aprovacoes"><TelaAprovacoes perfil={perfil} /></Exige>} />
        <Route path="clientes" element={<Exige perfil={perfil} recurso="clientes"><TelaClientes perfil={perfil} /></Exige>} />
        <Route path="clientes/:id" element={<Exige perfil={perfil} recurso="clientes"><FichaCliente perfil={perfil} /></Exige>} />
        <Route path="novo-lead" element={<Exige perfil={perfil} recurso="funil" editar><NovoLead perfil={perfil} /></Exige>} />
        <Route path="negocios/:id/contrato" element={<Exige perfil={perfil} recurso="orcamentos"><TelaContrato perfil={perfil} /></Exige>} />
        <Route path="negocios/:id/orcamento" element={<Exige perfil={perfil} recurso="orcamentos"><TelaOrcamento perfil={perfil} /></Exige>} />
        <Route path="orcamentos" element={<Exige perfil={perfil} recurso="orcamentos"><TelaOrcamentos perfil={perfil} /></Exige>} />
        <Route path="profissionais" element={<Exige perfil={perfil} recurso="especificadores"><TelaProfissionais perfil={perfil} /></Exige>} />
        <Route path="projetistas" element={<Exige perfil={perfil} recurso="agenda"><TelaProjetistas /></Exige>} />
        <Route path="historico" element={<Exige perfil={perfil} recurso="gestao"><TelaAuditoria /></Exige>} />
        <Route path="comissoes" element={<Exige perfil={perfil} recurso="gestao"><TelaComissoes /></Exige>} />
        <Route path="fila" element={<Exige perfil={perfil} recurso="fila"><TelaFila perfil={perfil} /></Exige>} />
        <Route path="modelo-briefing" element={<Exige perfil={perfil} recurso="modelo_briefing"><EditorModelo perfil={perfil} /></Exige>} />
        <Route path="negocios/:id/briefing" element={<Exige perfil={perfil} recurso="briefing"><TelaBriefing perfil={perfil} /></Exige>} />
        <Route path="rotina" element={<Exige perfil={perfil} recurso="rotina"><TelaRotina perfil={perfil} /></Exige>} />
        <Route path="paineis" element={<Exige perfil={perfil} recurso="gestao"><TelaPaineis /></Exige>} />
        <Route path="regras" element={<Exige perfil={perfil} recurso="parametros"><TelaRegras /></Exige>} />
        <Route path="parametros" element={<Exige perfil={perfil} recurso="parametros"><TelaParametros perfil={perfil} /></Exige>} />
      </Route>
    </Routes>
  );
}
