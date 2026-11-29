import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['dist/**', 'node_modules/**', 'artifacts/**', 'playwright-report/**', 'test-results/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.ts', 'scripts/**/*.ts', 'tests/**/*.ts'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    // Regra inegociável: src/core/ é simulação pura — ZERO Phaser, ZERO DOM, ZERO Math.random/Date.now
    files: ['src/core/**/*.ts'],
    languageOptions: {
      globals: {
        ...globals.es2022,
      },
    },
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['phaser', 'phaser/*', '@game/*', '@ui/*'],
              message: 'src/core/ não pode importar Phaser nem módulos de apresentação (@game/@ui).',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'window', message: 'src/core/ não pode acessar window.' },
        { name: 'document', message: 'src/core/ não pode acessar document.' },
        { name: 'localStorage', message: 'Use uma interface StorageAdapter injetada fora de src/core/.' },
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'Proibido Math.random() em src/core/. Use SeededRNG.',
        },
        {
          object: 'Date',
          property: 'now',
          message: 'Proibido Date.now() em src/core/. Use ticks simulados do ClockSystem.',
        },
      ],
    },
  },
);
