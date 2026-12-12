import globals from 'globals';
export default [
  { ignores: ['dist/**', 'node_modules/**', 'fallow-0.1.html'] },
  { files: ['src/**/*.js', 'tools/**/*.{js,mjs}', '*.js'], languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: { ...globals.browser, ...globals.node, ...globals.audioWorklet, fallow: 'readonly' } },
    rules: { 'no-undef': 'error', 'no-unused-vars': ['warn', { args: 'none', varsIgnorePattern: '^_', caughtErrors: 'none' }], 'no-const-assign': 'error', 'no-dupe-keys': 'error', 'no-unreachable': 'warn', 'no-import-assign': 'error' } },
];
