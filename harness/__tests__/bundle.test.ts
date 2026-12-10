import * as fs from 'fs';
import * as path from 'path';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const esbuild = require('esbuild');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { harnessBuildOptions } = require('../esbuild-options.js');

jest.setTimeout(30000);

const REPO = path.resolve(__dirname, '..', '..');

function listTs(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;
      out.push(...listTs(full));
    } else if (entry.name.endsWith('.ts')) {
      out.push(full);
    }
  }
  return out;
}

const isTest = (file: string) => file.includes('__tests__') || file.includes('.test.');
const rel = (file: string) => path.relative(REPO, file).split(path.sep).join('/');

describe('harness bundle', () => {
  let result: any;
  let inputs: string[];

  beforeAll(async () => {
    result = await esbuild.build(
      harnessBuildOptions({ write: false, metafile: true, logLevel: 'silent', sourcemap: false }),
    );
    inputs = Object.keys(result.metafile.inputs).map((input) =>
      rel(path.resolve(REPO, input)),
    );
  });

  it('builds without errors', () => {
    expect(result.errors).toEqual([]);
  });

  it('bundles main.ts and every file under src/ui', () => {
    const uiFiles = listTs(path.join(REPO, 'src', 'ui')).map(rel);
    expect(uiFiles.length).toBeGreaterThan(0);
    expect(inputs).toContain('main.ts');
    for (const file of uiFiles) {
      expect(inputs).toContain(file);
    }
  });

  it('reuses the recordings and bundles no test files', () => {
    expect(inputs).toContain('src/test-utils/openrouter-recordings/text-single-item.json');
    expect(inputs).toContain('src/test-utils/openrouter-recordings/error-401.json');
    expect(inputs.filter(isTest)).toEqual([]);
  });

  it('replaces the obsidian package with the shim', () => {
    expect(inputs.filter((input) => input.includes('node_modules/obsidian'))).toEqual([]);
    expect(inputs).toContain('harness/obsidian-shim.ts');
  });

  it('declares no copy of a UI export under harness/', () => {
    const names = new Set<string>();
    const exportPattern = /export (?:class|function|async function) (\w+)/g;
    for (const file of listTs(path.join(REPO, 'src', 'ui'))) {
      if (isTest(file)) continue;
      const source = fs.readFileSync(file, 'utf8');
      for (const match of source.matchAll(exportPattern)) names.add(match[1]);
    }
    expect(names.size).toBeGreaterThan(0);

    const harnessFiles = listTs(path.join(REPO, 'harness')).filter((file) => !isTest(file));
    expect(harnessFiles.length).toBeGreaterThan(0);
    for (const file of harnessFiles) {
      const source = fs.readFileSync(file, 'utf8');
      for (const name of names) {
        const declaration = new RegExp(`\\b(?:class|function)\\s+${name}\\b`);
        expect({ file: rel(file), name, declared: declaration.test(source) }).toEqual({
          file: rel(file),
          name,
          declared: false,
        });
      }
    }
  });

  it('outputs the plugin styles and the dark theme rules', () => {
    const css = result.outputFiles.find((file: any) => file.path.endsWith('harness.css'));
    expect(css).toBeDefined();
    expect(css.text).toContain('.ntr-food-card');
    expect(css.text).toContain('body.theme-dark');
  });

  it('defines the harness scripts in package.json', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf8'));
    expect(pkg.scripts.harness).toBe('node harness/build.mjs --serve');
    expect(pkg.scripts['harness:build']).toBe('node harness/build.mjs');
  });
});
