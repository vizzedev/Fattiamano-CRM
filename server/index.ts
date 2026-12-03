/**
 * DMC:    FTT-90-10-00-500A
 * Título: Infraestrutura › Servidor › Servidor web (estáticos, saúde, configuração e API de usuários)
 * BREX:   FTT-00-00-00-022A
 */
import express, { type NextFunction, type Request, type Response } from 'express';
import { existsSync } from 'node:fs';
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

const PASTA_ASSETS = path.join(PASTA_DIST, 'assets');
const TIPOS: Readonly<Record<string, string>> = { '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
const UM_ANO = 'public, max-age=31536000, immutable';

/**
 * Arquivos do build (/assets) têm o conteúdo no nome (hash): nunca mudam, então ficam em cache por
 * um ano. Se o navegador aceita, vai a cópia já comprimida (.br ou .gz) gerada no build.
 */
const COMPRIMIDOS: readonly { readonly codificacao: string; readonly extensao: string }[] = [
  { codificacao: 'br', extensao: '.br' },
  { codificacao: 'gzip', extensao: '.gz' },
];

function comprimidos(req: Request, res: Response, proximo: NextFunction): void {
  const nome = req.path.slice(1);
  const tipo = TIPOS[path.extname(nome)];
  // Só arquivos soltos de /assets (sem subpasta nem "..").
  if (!tipo || nome !== path.basename(nome)) { proximo(); return; }
  const aceita = String(req.headers['accept-encoding'] ?? '');
  const opcao = COMPRIMIDOS.find((c) => aceita.includes(c.codificacao) && existsSync(path.join(PASTA_ASSETS, nome + c.extensao)));
  if (!opcao) { proximo(); return; }
  res.set({ 'Content-Type': tipo, 'Content-Encoding': opcao.codificacao, 'Cache-Control': UM_ANO, Vary: 'Accept-Encoding' });
  res.sendFile(path.join(PASTA_ASSETS, nome + opcao.extensao));
}

app.use('/assets', comprimidos, express.static(PASTA_ASSETS, { index: false, immutable: true, maxAge: '365d' }));
app.use(express.static(PASTA_DIST, { index: false, maxAge: '1h' }));

// Rotas do app (SPA): qualquer GET que não seja arquivo devolve o index.html.
app.get(/.*/, (_req, res) => {
  res.set('Cache-Control', 'no-store').sendFile(path.join(PASTA_DIST, 'index.html'));
});

app.listen(PORTA, () => {
  console.log(JSON.stringify({ nivel: 'info', dmc: 'FTT-90-10-00-500A', msg: `ouvindo na porta ${PORTA}` }));
});
