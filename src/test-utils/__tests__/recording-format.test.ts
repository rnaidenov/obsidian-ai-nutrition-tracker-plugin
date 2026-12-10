import * as fs from 'fs';
import * as path from 'path';
import { Recording, toRequestUrlResponse } from '../recording-format';

describe('toRequestUrlResponse', () => {
  it('maps status, json, text and content-type header', () => {
    const recording: Recording = { meta: { source: 'hand-written' }, status: 201, body: { a: 1 } };
    const response = toRequestUrlResponse(recording);
    expect(response.status).toBe(201);
    expect(response.json).toEqual({ a: 1 });
    expect(response.text).toBe(JSON.stringify({ a: 1 }));
    expect(response.headers['content-type']).toBe('application/json');
  });
});

describe('recording-format.ts source', () => {
  it('imports nothing from Node', () => {
    const source = fs.readFileSync(path.join(__dirname, '..', 'recording-format.ts'), 'utf8');
    expect(source).not.toMatch(/require\(/);
    expect(source).not.toMatch(/from 'fs'/);
    expect(source).not.toMatch(/from 'path'/);
  });
});
