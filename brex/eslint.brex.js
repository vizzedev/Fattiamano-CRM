// DMC: FTT-00-00-00-022A | Título: BREX computável — ESLint
// Regras da BREX base (skill /dev, seção 9). Projeto em N1→N2: S2 como aviso.
export const brexRules = {
  'no-restricted-syntax': ['error', 'LabeledStatement', 'WithStatement'], // P10-01
  'no-fallthrough': 'error',
  'no-constant-condition': ['error', { checkLoops: 'all' }], // P10-02
  'max-lines-per-function': ['warn', { max: 60, skipBlankLines: true, skipComments: true }], // P10-04 (S2)
  complexity: ['warn', 10],
  'max-depth': ['warn', 3],
  'max-params': ['warn', 4],
  'max-lines': ['warn', { max: 300, skipBlankLines: true, skipComments: true }],
  'prefer-const': 'error', // P10-06
  'no-var': 'error',
  '@typescript-eslint/no-floating-promises': 'error', // P10-07
  '@typescript-eslint/switch-exhaustiveness-check': 'error',
  'no-eval': 'error', // P10-08
  'no-implied-eval': 'error',
  'no-new-func': 'error',
  'no-param-reassign': ['error', { props: true }], // P10-09
  '@typescript-eslint/no-explicit-any': 'error',
  '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
};
