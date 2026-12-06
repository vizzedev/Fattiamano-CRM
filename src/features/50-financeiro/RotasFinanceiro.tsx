/**
 * DMC:    FTT-50-00-40-400A
 * Título: Financeiro › Rotas da área financeira (fase 0, telas de exemplo)
 * BREX:   FTT-00-00-00-022A
 */
import { Navigate, Route, Routes } from 'react-router-dom';
import { sobDemanda } from '@/lib/sobDemanda';

const TelaContas = sobDemanda(() => import('./components/TelaContas').then((m) => m.TelaContas));
const TelaCaixa = sobDemanda(() => import('./components/TelaCaixa').then((m) => m.TelaCaixa));

export function RotasFinanceiro() {
  return (
    <Routes>
      <Route index element={<TelaContas tipo="receber" />} />
      <Route path="pagar" element={<TelaContas tipo="pagar" />} />
      <Route path="caixa" element={<TelaCaixa />} />
      <Route path="*" element={<Navigate to="/financeiro" replace />} />
    </Routes>
  );
}
