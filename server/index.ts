/**
 * DMC:    FTT-90-10-00-500A
 * Título: Infraestrutura › Servidor › Servidor web (estáticos, saúde, configuração e API de usuários)
 * BREX:   FTT-00-00-00-022A
 */
import express from 'express';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { rotasUsuarios } from './usuarios.ts';

const PORTA = Number(process.env['PORT'] ?? '3000');
const PASTA_DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');

/** Configuração pública entregue ao navegador em tempo de execução (nunca a service_role). */
function configPublica(): string {
  const cfg = {
    supabaseUrl: process.env['SUPABASE_URL'] ?? '',
    supabaseAnonKey: process.env['SUPABASE_ANON_KEY'] ?? '',
    ambiente: process.env['APP_AMBIENTE'] ?? 'producao',
  };
  return `window.__FTT_CONFIG__ = ${JSON.stringify(cfg)};`;
}

const app = express();
app.disable('x-powered-by');

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', servico: 'fattiamano-crm', hora: new Date().toISOString() });
});

app.get('/config.js', (_req, res) => {
  res.type('application/javascript').set('Cache-Control', 'no-store').send(configPublica());
});

app.use('/api/usuarios', rotasUsuarios());
app.use('/api', (_req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada.' });
});

app.use(express.static(PASTA_DIST, { index: false, maxAge: '1h' }));

// Rotas do app (SPA): qualquer GET que não seja arquivo devolve o index.html.
app.get(/.*/, (_req, res) => {
  res.set('Cache-Control', 'no-store').sendFile(path.join(PASTA_DIST, 'index.html'));
});

app.listen(PORTA, () => {
  console.log(JSON.stringify({ nivel: 'info', dmc: 'FTT-90-10-00-500A', msg: `ouvindo na porta ${PORTA}` }));
});
