const jestExpoPreset = require('jest-expo/jest-preset');

// Pacchetti pubblicati come ESM/TypeScript: Babel li deve trasformare anche se stanno in node_modules.
const ESM_PACKAGES = [
  '(jest-)?react-native',
  '@react-native(-community|-async-storage|-google-signin)?',
  'expo(nent)?',
  '@expo(nent)?',
  '@expo-google-fonts',
  'expo-router',
  'react-native-svg',
  'standard-navigation',
  'use-intl',
  'intl-messageformat',
  '@formatjs',
  '@schummar',
  'firebase',
  '@firebase',
];

module.exports = {
  ...jestExpoPreset,
  setupFiles: [...(jestExpoPreset.setupFiles ?? []), '<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    ...(jestExpoPreset.moduleNameMapper ?? {}),
    '^react-native-reanimated$': '<rootDir>/test-mocks/reanimated.js',
    '^react-native-reanimated/mock$': '<rootDir>/test-mocks/reanimated-mock.js',
    '^@/assets/(.*)$': '<rootDir>/assets/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  transformIgnorePatterns: [`node_modules/(?!(${ESM_PACKAGES.join('|')})(/|-|@))`],
  testMatch: ['<rootDir>/__tests__/**/*.test.[jt]s?(x)'],
  // I worktree delle aree stanno in .claude/worktrees/: verify nel checkout principale li ignora.
  modulePathIgnorePatterns: ['<rootDir>/.claude/'],
};
