const tsJestTransform = (tsconfig, diagnostics) => ({
  '^.+\\.ts$': ['ts-jest', { tsconfig, ...(diagnostics ? { diagnostics } : {}) }],
});

/** @type {import('jest').Config} */
const unit = {
  displayName: 'unit',
  rootDir: __dirname,
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>'],
  testMatch: ['**/__tests__/**/*.test.ts', '**/*.test.ts'],
  testPathIgnorePatterns: ['/node_modules/', '/lib/', '\\.live\\.test\\.ts$', '<rootDir>/harness/'],
  setupFiles: ['<rootDir>/src/test-utils/no-network.ts'],
  transform: tsJestTransform('tsconfig.jest.json'),
};

/** @type {import('jest').Config} */
const harness = {
  displayName: 'harness',
  rootDir: __dirname,
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/harness'],
  testMatch: ['<rootDir>/harness/__tests__/**/*.test.ts'],
  moduleNameMapper: { '^obsidian$': '<rootDir>/harness/obsidian-shim.ts' },
  setupFiles: ['<rootDir>/src/test-utils/no-network.ts'],
  setupFilesAfterEnv: ['<rootDir>/harness/__tests__/setup.ts'],
  transform: tsJestTransform('tsconfig.harness.json', { exclude: ['**/main.ts', '**/src/ui/**'] }),
};

module.exports = { unit, harness };
