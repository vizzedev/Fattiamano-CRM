/**
 * DMC:    FTT-40-00-30-400A
 * Título: Pós-venda › Rotas da área do pós-venda (fase 0, telas de exemplo)
 * BREX:   FTT-00-00-00-022A
 */
import { Navigate, Route, Routes } from 'react-router-dom';
import { sobDemanda } from '@/lib/sobDemanda';

const TelaFunilPos = sobDemanda(() => import('./components/TelaFunilPos').then((m) => m.TelaFunilPos));
const TelaEtapaPos = sobDemanda(() => import('./components/TelaEtapaPos').then((m) => m.TelaEtapaPos));
const TelaObra = sobDemanda(() => import('./components/TelaObra').then((m) => m.TelaObra));
const TelaMontadores = sobDemanda(() => import('./components/TelaMontadores').then((m) => m.TelaMontadores));
const TelaSaldoFabrica = sobDemanda(() => import('./components/TelaSaldoFabrica').then((m) => m.TelaSaldoFabrica));

export function RotasPosVenda() {
  return (
    <Routes>
      <Route index element={<TelaFunilPos />} />
      <Route path="etapa/:etapa" element={<TelaEtapaPos />} />
      <Route path="obras/:id" element={<TelaObra />} />
      <Route path="montadores" element={<TelaMontadores />} />
      <Route path="fabrica" element={<TelaSaldoFabrica />} />
      <Route path="*" element={<Navigate to="/pos-venda" replace />} />
    </Routes>
  );
}
