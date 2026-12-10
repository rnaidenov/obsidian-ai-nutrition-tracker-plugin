/** @jest-environment jsdom */
import { MountResult, mountHarness } from '../app';
import { THEMES } from '../fixtures';

let root: HTMLElement;
let mounted: MountResult | null = null;

beforeEach(() => {
  root = document.createElement('div');
  document.body.appendChild(root);
});

afterEach(() => {
  mounted?.unmount();
  mounted = null;
  document.body.innerHTML = '';
  document.body.className = '';
});

describe('theme class on body', () => {
  it.each(THEMES)('%s theme sets exactly its own class', async theme => {
    mounted = await mountHarness({ surface: 'settings-tab', state: 'full-day', root, theme });
    const other = theme === 'dark' ? 'light' : 'dark';
    expect(document.body.classList.contains(`theme-${theme}`)).toBe(true);
    expect(document.body.classList.contains(`theme-${other}`)).toBe(false);
  });

  it('defaults to the light theme', async () => {
    mounted = await mountHarness({ surface: 'settings-tab', state: 'full-day', root });
    expect(document.body.classList.contains('theme-light')).toBe(true);
    expect(document.body.classList.contains('theme-dark')).toBe(false);
  });

  it('removes both theme classes on unmount', async () => {
    mounted = await mountHarness({ surface: 'settings-tab', state: 'full-day', root, theme: 'dark' });
    mounted.unmount();
    mounted = null;
    expect(document.body.classList.contains('theme-light')).toBe(false);
    expect(document.body.classList.contains('theme-dark')).toBe(false);
  });
});
