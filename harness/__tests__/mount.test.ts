/** @jest-environment jsdom */
import { MountResult, mountHarness } from '../app';
import { LLM_INPUT, LONG_FOOD_NAME, LONG_MEAL_NAME, STATES, SURFACES, StateId, SurfaceId } from '../fixtures';
import { sanitizeMealName } from '../../src/utils/file';

let root: HTMLElement;
let mounted: MountResult | null = null;

const mount = async (surface: SurfaceId, state: StateId) => {
  mounted = await mountHarness({ surface, state, root });
  return mounted;
};

const waitFor = async <T>(find: () => T | null | undefined | false): Promise<T> => {
  const deadline = Date.now() + 3000;
  for (;;) {
    const found = find();
    if (found) return found;
    if (Date.now() > deadline) throw new Error('Timed out');
    await new Promise(resolve => setTimeout(resolve, 10));
  }
};

const text = (selector: string) => document.querySelector(selector)?.textContent ?? '';

beforeEach(() => {
  root = document.createElement('div');
  document.body.appendChild(root);
});

afterEach(() => {
  mounted?.unmount();
  mounted = null;
  document.body.innerHTML = '';
});

const cells = SURFACES.flatMap(surface => STATES.map(state => [surface, state] as const));

describe('every surface in every state', () => {
  it.each(cells)('%s / %s mounts and unmounts cleanly', async (surface, state) => {
    const result = await mount(surface, state);
    expect(root.querySelector('.harness-error')?.textContent ?? null).toBeNull();
    expect(document.body.dataset.harnessReady).toBe('true');
    result.unmount();
    expect(document.querySelector('.modal-container')).toBeNull();
    expect(document.body.dataset.harnessReady).toBeUndefined();
  });
});

describe('food-log', () => {
  it('full-day shows 6 cards', async () => {
    await mount('food-log', 'full-day');
    expect(root.querySelectorAll('.ntr-food-card')).toHaveLength(6);
  });

  it('empty-day shows no cards, the add button and the summary', async () => {
    await mount('food-log', 'empty-day');
    expect(root.querySelectorAll('.ntr-food-card')).toHaveLength(0);
    expect(root.querySelector('.nutrition-add-cta-btn')).not.toBeNull();
    expect(root.querySelector('.ntr-summary-card')).not.toBeNull();
  });

  it('long-name shows the full name', async () => {
    await mount('food-log', 'long-name');
    expect(root.querySelectorAll('.ntr-food-card')).toHaveLength(1);
    expect(root.querySelector('.ntr-food-card-title')?.textContent).toBe(LONG_FOOD_NAME);
    expect(LONG_FOOD_NAME.length).toBeGreaterThanOrEqual(80);
  });

  it('uses the fixed clock for the file name', async () => {
    const result = await mount('food-log', 'full-day');
    expect(result.files.has('tracker/health/food/log/2026-12-10.md')).toBe(true);
  });
});

describe('meal-note', () => {
  it('full-day shows the 3 items of the first meal', async () => {
    await mount('meal-note', 'full-day');
    expect(root.querySelectorAll('.ntr-food-card')).toHaveLength(3);
  });

  it('empty-day shows no cards', async () => {
    await mount('meal-note', 'empty-day');
    expect(root.querySelectorAll('.ntr-food-card')).toHaveLength(0);
    expect(root.querySelector('.ntr-summary-card')).not.toBeNull();
  });

  it('long-name shows the long meal name', async () => {
    await mount('meal-note', 'long-name');
    expect(LONG_MEAL_NAME.length).toBeGreaterThanOrEqual(80);
    expect(root.querySelector('.inline-title')?.textContent).toBe(sanitizeMealName(LONG_MEAL_NAME));
  });
});

describe('food-input-modal', () => {
  it('full-day shows the meal search', async () => {
    await mount('food-input-modal', 'full-day');
    expect(document.querySelector('.nutrition-tracker-meal-selection')).not.toBeNull();
  });

  it('empty-day has no meal search', async () => {
    await mount('food-input-modal', 'empty-day');
    expect(document.querySelector('.nutrition-tracker-meal-selection')).toBeNull();
  });

  it('long-name prefills the description', async () => {
    await mount('food-input-modal', 'long-name');
    const textarea = document.querySelector<HTMLTextAreaElement>('.nutrition-tracker-food-input');
    expect(textarea?.value).toBe(LONG_FOOD_NAME);
  });
});

describe('edit-modal', () => {
  it('has the edit title and names the sample entry in empty-day', async () => {
    await mount('edit-modal', 'empty-day');
    expect(text('.modal-content h2')).toBe('Edit food entry');
    expect(text('.nutrition-tracker-edit-notice')).toContain('2 boiled eggs');
  });

  it('names the first log entry in full-day', async () => {
    await mount('edit-modal', 'full-day');
    expect(text('.nutrition-tracker-edit-notice')).toContain('Greek yogurt with honey');
  });
});

describe('confirm-modal', () => {
  it.each([
    ['empty-day', '2 boiled eggs'],
    ['full-day', 'Greek yogurt with honey'],
    ['long-name', LONG_FOOD_NAME],
  ] as const)('%s message names the target', async (state, food) => {
    await mount('confirm-modal', state);
    expect(text('.ntr-confirm-message')).toContain(food);
  });
});

describe('settings-tab', () => {
  it('full-day shows the custom model name and goal 2200', async () => {
    await mount('settings-tab', 'full-day');
    const values = Array.from(root.querySelectorAll<HTMLInputElement>('.harness-settings input')).map(i => i.value);
    expect(values).toContain('anthropic/claude-3.5-sonnet');
    expect(values).toContain('2200');
  });

  it('empty-day shows the default goal 2000', async () => {
    await mount('settings-tab', 'empty-day');
    const values = Array.from(root.querySelectorAll<HTMLInputElement>('.harness-settings input')).map(i => i.value);
    expect(values).toContain('2000');
    expect(values).not.toContain('2200');
  });
});

describe('llm-error', () => {
  it.each(['food-input-modal', 'edit-modal'] as const)('%s shows the 401 error', async surface => {
    const result = await mount(surface, 'llm-error');
    const message = document.querySelector('.nutrition-tracker-error-message.visible');
    expect(message?.textContent).toContain('401');
    expect(result.calls).toHaveLength(1);
    expect(result.calls[0].url).toBe('https://openrouter.ai/api/v1/chat/completions');
  });
});

describe('AC5: a modal submit writes the recorded item', () => {
  it('shows the recorded food in the food log with no network call', async () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch');
    const result = await mount('food-input-modal', 'empty-day');
    const textarea = document.querySelector<HTMLTextAreaElement>('.nutrition-tracker-food-input') as HTMLTextAreaElement;
    textarea.value = LLM_INPUT;
    textarea.dispatchEvent(new Event('input'));
    document.querySelector<HTMLButtonElement>('.nutrition-tracker-process-button-setting button')?.click();

    await waitFor(() => root.querySelectorAll('.ntr-food-card').length === 1);
    expect(root.querySelector('.ntr-food-card-title')?.textContent).toBe('Boiled egg');
    expect(document.querySelector('.modal-container')).toBeNull();
    expect(result.calls).toHaveLength(1);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(document.querySelector('.nutrition-tracker-error-message.visible')).toBeNull();
    fetchSpy.mockRestore();
  });
});
