import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { RECORDINGS_DIR, loadRecording, recordedRequestUrl, saveRecording } from '../recordings';

describe('recordings', () => {
  const names = fs
    .readdirSync(RECORDINGS_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.replace(/\.json$/, ''));

  it('finds recordings', () => {
    expect(names.length).toBeGreaterThan(0);
  });

  it.each(names)('loads %s with meta.source, status and body', (name) => {
    const rec = loadRecording(name);
    expect(['hand-written', 'live']).toContain(rec.meta.source);
    expect(typeof rec.status).toBe('number');
    expect(rec.body).toBeDefined();
  });

  it('throws an error naming a missing file', () => {
    expect(() => loadRecording('does-not-exist')).toThrow('does-not-exist.json');
  });

  it('records the call and returns the recorded response', async () => {
    const { requestFn, calls } = recordedRequestUrl('error-401');
    const res = await requestFn('https://example.test/a');
    expect(calls).toEqual([{ url: 'https://example.test/a' }]);
    expect(res.status).toBe(401);
    expect(res.json).toEqual(loadRecording('error-401').body);
  });

  it('saves a recording that loads again', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'recordings-'));
    try {
      const rec = { meta: { source: 'live' as const }, status: 200, body: { ok: true } };
      const file = saveRecording('saved', rec, dir);
      expect(file).toBe(path.join(dir, 'saved.json'));
      expect(fs.readFileSync(file, 'utf8').endsWith('}\n')).toBe(true);
      expect(loadRecording('saved', dir)).toEqual(rec);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
