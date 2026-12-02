// DMC: FTT-00-00-00-022B | Título: BREX computável — configuração ESLint do projeto
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';
import { brexRules } from './brex/eslint.brex.js';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'supabase', 'public', 'brex/check-dmc.ts', 'brex/.dependency-cruiser.cjs'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { 'react-hooks': reactHooks },
    rules: { ...reactHooks.configs.recommended.rules, ...brexRules },
  },
  { files: ['**/*.js'], extends: [js.configs.recommended], languageOptions: { globals: globals.node } },
);
