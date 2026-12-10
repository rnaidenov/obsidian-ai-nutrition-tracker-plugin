// No import of ../no-network: these tests prove that jest.config.js loads it as a setup file.
const BLOCKED = 'Network call blocked in tests';

describe('no-network setup', () => {
  test('fetch is blocked', () => {
    expect(() => fetch('https://openrouter.ai')).toThrow(BLOCKED);
  });

  test('https.request is blocked', () => {
    expect(() => require('https').request('https://openrouter.ai')).toThrow(`${BLOCKED}: https.request`);
  });

  test('http.get is blocked', () => {
    expect(() => require('http').get('http://example.com')).toThrow(`${BLOCKED}: http.get`);
  });
});
