import { mountHarness } from './app';
import { SURFACES, STATES, THEMES } from './fixtures';

type Param = 'surface' | 'state' | 'theme';

const GROUPS: { param: Param; ids: readonly string[]; fallback: string }[] = [
  { param: 'surface', ids: SURFACES, fallback: 'food-log' },
  { param: 'state', ids: STATES, fallback: 'full-day' },
  { param: 'theme', ids: THEMES, fallback: 'light' },
];

function showError(message: string): void {
  const error = document.createElement('div');
  error.className = 'harness-error';
  error.textContent = message;
  document.body.appendChild(error);
}

function hrefFor(params: URLSearchParams, param: Param, id: string): string {
  const next = new URLSearchParams(params);
  next.set(param, id);
  return `?${next.toString()}`;
}

function renderToolbar(params: URLSearchParams, current: Record<Param, string>): HTMLElement {
  const toolbar = document.createElement('div');
  toolbar.className = 'harness-toolbar';
  for (const group of GROUPS) {
    const section = document.createElement('span');
    section.className = 'harness-toolbar-group';
    for (const id of group.ids) {
      const link = document.createElement('a');
      link.textContent = id;
      link.href = hrefFor(params, group.param, id);
      if (current[group.param] === id) link.setAttribute('aria-current', 'page');
      section.appendChild(link);
    }
    toolbar.appendChild(section);
  }
  return toolbar;
}

async function main(): Promise<void> {
  const params = new URLSearchParams(location.search);
  const current = {} as Record<Param, string>;
  for (const group of GROUPS) {
    const value = params.get(group.param) ?? group.fallback;
    if (!group.ids.includes(value)) {
      showError(`Unknown ${group.param} "${value}". Valid ids: ${group.ids.join(', ')}`);
      return;
    }
    current[group.param] = value;
  }

  if (params.get('toolbar') !== '0') {
    document.body.appendChild(renderToolbar(params, current));
  }
  const root = document.createElement('div');
  root.className = 'harness-root';
  document.body.appendChild(root);

  try {
    await mountHarness({
      surface: current.surface as (typeof SURFACES)[number],
      state: current.state as (typeof STATES)[number],
      theme: current.theme as (typeof THEMES)[number],
      root,
    });
  } catch (error) {
    showError(error instanceof Error ? error.message : String(error));
  }
}

void main();
