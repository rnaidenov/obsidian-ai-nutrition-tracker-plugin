const base = require('./jest.config.js');

module.exports = {
  ...base,
  testMatch: ['**/*.live.test.ts'],
  testPathIgnorePatterns: ['/node_modules/', '/lib/'],
  setupFiles: [],
  testTimeout: 60000,
};
