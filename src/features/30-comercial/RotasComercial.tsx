/**
 * DMC:    FTT-30-00-30-400A
 * Título: Comercial › Rotas da área comercial
 * BREX:   FTT-00-00-00-022A
 */
import { Route, Routes } from 'react-router-dom';
import type { Perfil } from '@/features/10-acesso';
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

const GESTAO = new Set<Perfil['papel']>(['diretoria', 'gerente_comercial']);

export function RotasComercial({ perfil }: { readonly perfil: Perfil }) {
  return (
    <Routes>
      <Route element={<LayoutComercial perfil={perfil} />}>
        <Route index element={<TelaFunil perfil={perfil} />} />
        <Route path="agenda" element={<TelaAgenda perfil={perfil} />} />
        <Route path="negocios/:id" element={<TelaNegocio perfil={perfil} />} />
        <Route path="negocios/:id/proposta" element={<MesaNegociacao perfil={perfil} />} />
        <Route path="aprovacoes" element={<TelaAprovacoes perfil={perfil} />} />
        <Route path="clientes" element={<TelaClientes />} />
        <Route path="clientes/:id" element={<FichaCliente perfil={perfil} />} />
        <Route path="novo-lead" element={<NovoLead perfil={perfil} />} />
        <Route path="negocios/:id/contrato" element={<TelaContrato perfil={perfil} />} />
        <Route path="negocios/:id/orcamento" element={<TelaOrcamento perfil={perfil} />} />
        <Route path="orcamentos" element={<TelaOrcamentos perfil={perfil} />} />
        <Route path="profissionais" element={<TelaProfissionais perfil={perfil} />} />
        <Route path="projetistas" element={<TelaProjetistas />} />
        <Route path="historico" element={<TelaAuditoria />} />
        <Route path="comissoes" element={GESTAO.has(perfil.papel) ? <TelaComissoes /> : <p className="text-texto-suave">Só a gestão comercial vê as comissões.</p>} />
        <Route path="rotina" element={<TelaRotina perfil={perfil} />} />
        <Route path="paineis" element={GESTAO.has(perfil.papel) ? <TelaPaineis /> : <p className="text-texto-suave">Só a gestão comercial vê os painéis.</p>} />
        <Route path="regras" element={<TelaRegras />} />
        <Route path="parametros" element={<TelaParametros perfil={perfil} />} />
      </Route>
    </Routes>
  );
}
