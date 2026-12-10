import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { loadDotEnv, parseDotEnv } from '../env';

describe('parseDotEnv', () => {
  it('skips comments and blank lines', () => {
    expect(parseDotEnv('# note\n\nA=1\n  # indented\nB=2\n')).toEqual({ A: '1', B: '2' });
  });

  it('trims and strips one pair of matching quotes', () => {
    expect(parseDotEnv(' A = "x y" \nB=\'z\'\nC="mixed\'')).toEqual({
      A: 'x y',
      B: 'z',
      C: '"mixed\'',
    });
  });

  it('allows a leading export', () => {
    expect(parseDotEnv('export A=1')).toEqual({ A: '1' });
  });

  it('keeps = signs inside the value', () => {
    expect(parseDotEnv('A=b=c==')).toEqual({ A: 'b=c==' });
  });

  it('ignores a line without = and an empty key', () => {
    expect(parseDotEnv('NOEQUALS\n=value\nA=1')).toEqual({ A: '1' });
  });

  it('reads the real .env.example and names OPENROUTER_API_KEY', () => {
    const text = fs.readFileSync(path.join(__dirname, '../../../.env.example'), 'utf8');
    expect(parseDotEnv(text)).toHaveProperty('OPENROUTER_API_KEY');
  });
});

describe('loadDotEnv', () => {
  let dir: string;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'env-test-'));
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('returns {} for a missing file and changes nothing', () => {
    const env: NodeJS.ProcessEnv = { A: '1' };
    expect(loadDotEnv(path.join(dir, 'missing.env'), env)).toEqual({});
    expect(env).toEqual({ A: '1' });
  });

  it('does not overwrite a non-empty variable', () => {
    const file = path.join(dir, '.env');
    fs.writeFileSync(file, 'A=file\nB=file\n');
    const env: NodeJS.ProcessEnv = { A: 'shell' };
    expect(loadDotEnv(file, env)).toEqual({ A: 'file', B: 'file' });
    expect(env).toEqual({ A: 'shell', B: 'file' });
  });

  it('fills an empty variable', () => {
    const file = path.join(dir, '.env');
    fs.writeFileSync(file, 'A=file\n');
    const env: NodeJS.ProcessEnv = { A: '' };
    loadDotEnv(file, env);
    expect(env.A).toBe('file');
  });
});
