import * as fs from 'fs';
import * as path from 'path';

const read = (file: string) => fs.readFileSync(path.join(__dirname, '..', '..', file), 'utf8');

const normalize = (value: string) => value.replace(/\s+/g, '').toLowerCase();

const themeBlock = (css: string, theme: string): string => {
  const start = css.indexOf(`body.${theme} {`);
  if (start < 0) throw new Error(`Missing block body.${theme}`);
  return css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
};

const declarations = (block: string): Map<string, string> => {
  const map = new Map<string, string>();
  for (const match of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) map.set(match[1], normalize(match[2]));
  return map;
};

const css = read('harness/harness.css');
const light = declarations(themeBlock(css, 'theme-light'));
const dark = declarations(themeBlock(css, 'theme-dark'));

const rows = [...read('harness/obsidian-colors.md').matchAll(/^\|\s*(--[a-z][\w-]*)\s*\|\s*([^|\s]+)\s*\|\s*([^|\s]+)\s*\|$/gm)].map(
  match => ({ name: match[1], light: match[2], dark: match[3] })
);

describe('harness.css themes', () => {
  it('has at least 16 color rows in obsidian-colors.md', () => {
    expect(rows.length).toBeGreaterThanOrEqual(16);
  });

  it.each(rows.map(row => [row.name, row] as const))('%s has the documented values', (_name, row) => {
    expect(light.get(row.name)).toBe(normalize(row.light));
    expect(dark.get(row.name)).toBe(normalize(row.dark));
  });

  it('declares every variable that styles.css uses and does not define', () => {
    const styles = read('styles.css');
    const used = new Set([...styles.matchAll(/var\(\s*(--[\w-]+)/g)].map(match => match[1]));
    const own = new Set([...styles.matchAll(/(--[\w-]+)\s*:/g)].map(match => match[1]));
    const setByCode = ['--progress-width'];
    const needed = [...used].filter(name => !own.has(name) && !setByCode.includes(name));
    expect(needed.length).toBeGreaterThan(0);
    for (const name of needed) {
      expect([name, light.has(name)]).toEqual([name, true]);
      expect([name, dark.has(name)]).toEqual([name, true]);
    }
  });

  it('does not restyle plugin classes', () => {
    expect(css).not.toMatch(/\.ntr-|\.nutrition-/);
  });
});
