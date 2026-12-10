const { unit } = require('./jest.projects');

module.exports = {
  ...unit,
  displayName: 'live',
  testMatch: ['**/*.live.test.ts'],
  testPathIgnorePatterns: ['/node_modules/', '/lib/'],
  setupFiles: [],
  testTimeout: 60000,
};
