/**
 * DMC:    FTT-90-00-00-900A
 * Título: Infraestrutura › Configuração do Vite
 * BREX:   FTT-00-00-00-022A
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Depois do build, grava ao lado de cada .js e .css uma cópia comprimida (.br e .gz).
 * O servidor entrega a comprimida a quem aceita: cerca de 70% menos bytes, sem gastar CPU a cada pedido.
 */
function comprimirArquivos(): Plugin {
  return {
    name: 'ftt-comprimir',
    apply: 'build',
    closeBundle() {
      const pasta = path.resolve('dist/assets');
      for (const nome of readdirSync(pasta)) {
        if (!/\.(js|mjs|css|svg)$/.test(nome)) continue;
        const conteudo = readFileSync(path.join(pasta, nome));
        writeFileSync(path.join(pasta, `${nome}.br`), brotliCompressSync(conteudo, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }));
        writeFileSync(path.join(pasta, `${nome}.gz`), gzipSync(conteudo, { level: 9 }));
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), comprimirArquivos()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    rollupOptions: {
      output: {
        // Bibliotecas em arquivos próprios: mudam pouco, então o navegador as mantém em cache
        // entre uma publicação e outra (só o código do app é baixado de novo).
        manualChunks(id) {
          // Peças do quadro (arraste, filtros) usadas pelos funis do comercial e do pós-venda: um pedaço
          // só delas, baixado com o primeiro funil aberto, fora do que a tela inicial baixa.
          if (/[\\/]30-comercial[\\/]10-funil[\\/](components[\\/](Arraste|PreviaDoArraste|ContadorRolante|FiltroPessoas|FiltrosFunil|Segmentado|pilula)|useAteOFundo|useRolarQuadro|transicao)/.test(id)) return 'quadro';
          if (!id.includes('node_modules')) return undefined;
          if (/[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) return 'react';
          if (/[\\/]node_modules[\\/](@supabase|@tanstack|zod)[\\/]/.test(id)) return 'supabase';
          if (id.includes('lucide-react')) return 'icones';
          // Leitor de PDF do Promob: pesado e usado só na mesa; fica fora do que a tela inicial baixa.
          if (id.includes('pdfjs-dist')) return undefined;
          return 'bibliotecas';
        },
      },
    },
  },
  test: { environment: 'node', include: ['src/**/*.test.ts', 'server/**/*.test.ts'] },
});
