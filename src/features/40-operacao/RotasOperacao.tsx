/**
 * DMC:    FTT-40-00-30-400A
 * Título: Operação › Rotas da área da operação (fase 0, telas de exemplo)
 * BREX:   FTT-00-00-00-022A
 */
import { Navigate, Route, Routes } from 'react-router-dom';
import { sobDemanda } from '@/lib/sobDemanda';

const TelaFunilOp = sobDemanda(() => import('./components/TelaFunilOp').then((m) => m.TelaFunilOp));
const TelaEtapaOp = sobDemanda(() => import('./components/TelaEtapaOp').then((m) => m.TelaEtapaOp));
const TelaObra = sobDemanda(() => import('./components/TelaObra').then((m) => m.TelaObra));
const TelaMontadores = sobDemanda(() => import('./components/TelaMontadores').then((m) => m.TelaMontadores));
const TelaSaldoFabrica = sobDemanda(() => import('./components/TelaSaldoFabrica').then((m) => m.TelaSaldoFabrica));

export function RotasOperacao() {
  return (
    <Routes>
      <Route index element={<TelaFunilOp />} />
      <Route path="etapa/:etapa" element={<TelaEtapaOp />} />
      <Route path="obras/:id" element={<TelaObra />} />
      <Route path="montadores" element={<TelaMontadores />} />
      <Route path="fabrica" element={<TelaSaldoFabrica />} />
      <Route path="*" element={<Navigate to="/operacao" replace />} />
    </Routes>
  );
}
