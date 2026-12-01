const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // src/site è generata da tools/sync-from-site.mjs; leafletAssets da tools/embed-leaflet.mjs.
    ignores: ['node_modules/', '.claude/', 'android/', 'ios/', '.expo/', 'coverage/', 'src/site/', 'src/ui/map/leafletAssets.ts'],
  },
  {
    files: ['jest.setup.ts', '__tests__/**', 'test-mocks/**'],
    languageOptions: { globals: { jest: 'readonly' } },
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
]);
