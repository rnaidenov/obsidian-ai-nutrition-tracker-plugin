import { createNodeRequestUrl } from '../node-request-url';

const fakeFetch = (status: number, text: string, headers: Record<string, string> = {}) =>
  jest.fn().mockResolvedValue({
    status,
    headers: { forEach: (cb: (value: string, key: string) => void) => Object.entries(headers).forEach(([k, v]) => cb(v, k)) },
    text: async () => text
  });

describe('createNodeRequestUrl', () => {
  it('passes method, headers and body to fetch', async () => {
    const fetchImpl = fakeFetch(200, '{}');
    await createNodeRequestUrl(fetchImpl as unknown as typeof fetch)({
      url: 'https://example.test/api',
      method: 'POST',
      headers: { Authorization: 'Bearer k' },
      body: '{"a":1}'
    });
    expect(fetchImpl).toHaveBeenCalledWith('https://example.test/api', {
      method: 'POST',
      headers: { Authorization: 'Bearer k' },
      body: '{"a":1}'
    });
  });

  it('parses a JSON body and copies headers', async () => {
    const fetchImpl = fakeFetch(200, '{"ok":true}', { 'content-type': 'application/json' });
    const res = await createNodeRequestUrl(fetchImpl as unknown as typeof fetch)({ url: 'https://example.test' });
    expect(res.status).toBe(200);
    expect(res.json).toEqual({ ok: true });
    expect(res.text).toBe('{"ok":true}');
    expect(res.headers).toEqual({ 'content-type': 'application/json' });
  });

  it('gives json undefined for a non-JSON body', async () => {
    const fetchImpl = fakeFetch(200, 'not json');
    const res = await createNodeRequestUrl(fetchImpl as unknown as typeof fetch)({ url: 'https://example.test' });
    expect(res.text).toBe('not json');
    expect(res.json).toBeUndefined();
  });

  it('passes a 401 status through', async () => {
    const fetchImpl = fakeFetch(401, '{"error":"bad key"}');
    const res = await createNodeRequestUrl(fetchImpl as unknown as typeof fetch)({ url: 'https://example.test' });
    expect(res.status).toBe(401);
    expect(res.json).toEqual({ error: 'bad key' });
  });

  it('accepts a string URL and defaults to GET', async () => {
    const fetchImpl = fakeFetch(200, '{}');
    await createNodeRequestUrl(fetchImpl as unknown as typeof fetch)('https://example.test/x' as any);
    expect(fetchImpl).toHaveBeenCalledWith('https://example.test/x', { method: 'GET', headers: undefined, body: undefined });
  });
});
