// DMC: FTT-00-00-00-022D | Título: BREX computável — verificação de cabeçalhos DMC x DMRL
// Roda com `node brex/check-dmc.ts` (Node 22.18+ executa TypeScript sem compilar).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const RAIZ = path.resolve(import.meta.dirname, '..');
const PASTAS = ['src', 'server'];
const EXTENSOES = new Set(['.ts', '.tsx']);
const MAX_ARQUIVOS = 2000; // P10-02: laço com limite
const PADRAO_DMC = /DMC:\s+(FTT-\d{2}-\d{2}-\d{2}-\d{3}[A-Z])/;

function listarArquivos(pasta: string, acumulado: string[]): string[] {
  for (const nome of readdirSync(pasta)) {
    if (acumulado.length >= MAX_ARQUIVOS) throw new Error(`Mais de ${MAX_ARQUIVOS} arquivos; aumente o limite com motivo.`);
    const caminho = path.join(pasta, nome);
    if (statSync(caminho).isDirectory()) listarArquivos(caminho, acumulado);
    else if (EXTENSOES.has(path.extname(nome)) && !nome.endsWith('.d.ts')) acumulado.push(caminho);
  }
  return acumulado;
}

const dmrl = readFileSync(path.join(RAIZ, 'docs/DMRL.md'), 'utf8');
const problemas: string[] = [];
const vistos = new Map<string, string>();

for (const pasta of PASTAS) {
  for (const arquivo of listarArquivos(path.join(RAIZ, pasta), [])) {
    const rel = path.relative(RAIZ, arquivo);
    const cabecalho = readFileSync(arquivo, 'utf8').slice(0, 600);
    const dmc = PADRAO_DMC.exec(cabecalho)?.[1];
    if (!dmc) { problemas.push(`${rel}: sem cabeçalho DMC`); continue; }
    if (!dmrl.includes(dmc)) problemas.push(`${rel}: ${dmc} não está na docs/DMRL.md`);
    const repetido = vistos.get(dmc);
    if (repetido) problemas.push(`${rel}: ${dmc} repetido (também em ${repetido})`);
    vistos.set(dmc, rel);
  }
}

if (problemas.length > 0) {
  console.error(`check-dmc: ${problemas.length} problema(s)\n- ${problemas.join('\n- ')}`);
  process.exit(1);
}
console.log(`check-dmc: ${vistos.size} módulos conferidos, todos na DMRL.`);
