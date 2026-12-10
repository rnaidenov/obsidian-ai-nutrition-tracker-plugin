test('live config is flat and matches only live tests', () => {
  const live = require('../../jest.live.config.js');
  expect(live.testMatch).toEqual(['**/*.live.test.ts']);
  expect(live.setupFiles).toEqual([]);
  expect(live).not.toHaveProperty('projects');
});
