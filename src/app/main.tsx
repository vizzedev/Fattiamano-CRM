/**
 * DMC:    FTT-00-30-00-400A
 * Título: Núcleo › App › Ponto de entrada
 * BREX:   FTT-00-00-00-022A
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import '@/styles/tokens.css';
import { aplicarPreferencias, ControlesTela, lerPreferencias } from '@/features/00-nucleo';
import { App } from './App';

// Tema e escala antes do primeiro desenho, para a tela não piscar no tema errado.
aplicarPreferencias(lerPreferencias());

const clienteConsultas = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });
const raiz = document.getElementById('root');
if (!raiz) throw new Error('Elemento #root não encontrado no index.html.');

createRoot(raiz).render(
  <StrictMode>
    <QueryClientProvider client={clienteConsultas}>
      <BrowserRouter>
        <App />
        <ControlesTela />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
