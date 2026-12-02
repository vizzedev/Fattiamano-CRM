/**
 * DMC:    FTT-30-00-30-400A
 * Título: Comercial › Rotas da área comercial
 * BREX:   FTT-00-00-00-022A
 */
import { Route, Routes } from 'react-router-dom';
import type { Perfil } from '@/features/10-acesso';
import { LayoutComercial } from './00-base/components/LayoutComercial';
import { TelaFunil } from './10-funil/components/TelaFunil';
import { TelaNegocio } from './20-negocio/components/TelaNegocio';
import { MesaNegociacao } from './30-negociacao/components/MesaNegociacao';
import { TelaAprovacoes } from './30-negociacao/components/TelaAprovacoes';
import { FichaCliente } from './40-clientes/components/FichaCliente';
import { NovoLead } from './40-clientes/components/NovoLead';
import { TelaClientes } from './40-clientes/components/TelaClientes';

export function RotasComercial({ perfil }: { readonly perfil: Perfil }) {
  return (
    <Routes>
      <Route element={<LayoutComercial perfil={perfil} />}>
        <Route index element={<TelaFunil perfil={perfil} />} />
        <Route path="negocios/:id" element={<TelaNegocio perfil={perfil} />} />
        <Route path="negocios/:id/proposta" element={<MesaNegociacao perfil={perfil} />} />
        <Route path="aprovacoes" element={<TelaAprovacoes perfil={perfil} />} />
        <Route path="clientes" element={<TelaClientes />} />
        <Route path="clientes/:id" element={<FichaCliente />} />
        <Route path="novo-lead" element={<NovoLead perfil={perfil} />} />
      </Route>
    </Routes>
  );
}
