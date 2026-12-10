/** @jest-environment node */
import * as fs from 'fs';
import * as path from 'path';
import { SURFACES, STATES, THEMES } from '../fixtures';

const harnessReadme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
const rootReadme = fs.readFileSync(path.join(__dirname, '..', '..', 'README.md'), 'utf8');

describe('harness README', () => {
  it('names the start command, the ready marker and screenshots', () => {
    expect(harnessReadme).toContain('npm run harness');
    expect(harnessReadme).toContain('data-harness-ready');
    expect(harnessReadme).toContain('screenshot');
  });

  it.each([...SURFACES, ...STATES, ...THEMES])('lists the id %s', id => {
    expect(harnessReadme).toContain(id);
  });

  it('is linked from the root README', () => {
    expect(rootReadme).toContain('harness/README.md');
  });
});
