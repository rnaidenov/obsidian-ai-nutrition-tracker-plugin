import { App, Plugin, RequestUrlParam, Vault, notices, setRequestUrlHandler } from 'obsidian';
import NutritionTrackerPlugin from '../main';
import { createMemoryVault } from '../src/test-utils/fake-vault';
import { toRequestUrlResponse } from '../src/test-utils/recording-format';
import { PluginContext } from '../src/types/plugin-context';
import { PluginSettings } from '../src/types/settings';
import * as FoodLogOps from '../src/utils/food-log/manager';
import { generateCardLayout } from '../src/utils/layout-generator';
import * as MealOps from '../src/utils/meal/manager';
import { writeMeals } from '../src/utils/meal/meal-storage';
import { getTodayString, sanitizeMealName as sanitize } from '../src/utils/file';
import { fixClock, HARNESS_NOW } from './clock';
import {
  LLM_INPUT,
  RECORDINGS,
  RECORDING_NAME,
  StateId,
  SurfaceId,
  ThemeId,
  entriesFor,
  mealsFor,
  settingsFor,
  targetEntryFor,
} from './fixtures';
import { renderNote } from './render-note';

export interface MountParams {
  surface: SurfaceId;
  state: StateId;
  root: HTMLElement;
  now?: Date;
  theme?: ThemeId;
}

export interface MountResult {
  plugin: Plugin;
  app: App;
  files: Map<string, string>;
  notices: string[];
  calls: RequestUrlParam[];
  unmount(): void;
}

const WAIT_MS = 3000;

async function waitFor<T>(find: () => T | null | undefined | false, what: string): Promise<T> {
  const deadline = Date.now() + WAIT_MS;
  for (;;) {
    const found = find();
    if (found) return found;
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${what}`);
    await new Promise(resolve => setTimeout(resolve, 10));
  }
}

async function seed(ctx: PluginContext, state: StateId, surface: SurfaceId): Promise<void> {
  const entries = entriesFor(state);
  if (state === 'empty-day') {
    const sample = targetEntryFor(state);
    await FoodLogOps.createOrUpdateFoodLog(ctx, [sample]);
    await FoodLogOps.deleteFoodLogItem(ctx, sample.id);
  } else {
    await FoodLogOps.createOrUpdateFoodLog(ctx, entries);
  }

  const meals = mealsFor(state, surface);
  if (meals.length > 0) {
    await writeMeals(ctx.vault, ctx.settings, meals);
    for (const meal of meals) await MealOps.createMealNote(ctx, meal);
  }
}

export async function mountHarness({
  surface,
  state,
  root,
  now = HARNESS_NOW,
  theme = 'light',
}: MountParams): Promise<MountResult> {
  const restoreClock = fixClock(now);
  document.body.classList.remove('theme-light', 'theme-dark');
  document.body.classList.add(`theme-${theme}`);
  let unmounted = false;

  const memory = createMemoryVault();
  const settings: PluginSettings = settingsFor(state);
  const calls: RequestUrlParam[] = [];
  const recording = RECORDINGS[RECORDING_NAME[state]];
  setRequestUrlHandler(async request => {
    calls.push(request);
    return toRequestUrlResponse(recording);
  });

  const showNote = (path: string) => {
    if (unmounted) return;
    const content = memory.files.get(path);
    if (content === undefined) return;
    root.empty();
    const view = root.createDiv('harness-note');
    const basename = path.split('/').pop()?.replace(/\.md$/, '') ?? path;
    const noteEl = view.createDiv();
    renderNote(content, noteEl);
    const title = document.createElement('div');
    title.className = 'inline-title';
    title.textContent = basename;
    noteEl.prepend(title);
  };
  const todayPath = () => `${settings.logStoragePath}/${getTodayString()}.md`;

  const app = new App(memory, file => showNote(file.path));
  const vault = app.vault as unknown as Vault;
  const ctx = { vault, app, settings } as unknown as PluginContext;

  const clearNotices = () => {
    notices.length = 0;
    document.body.querySelector('.notice-container')?.remove();
  };

  await seed(ctx, state, surface);

  const plugin = new NutritionTrackerPlugin(app, { id: 'ai-nutrition-tracker' }, settings);
  let loaded = true;
  try {
    await plugin.onload();
  } catch (error) {
    loaded = false;
    const errorEl = root.createDiv('harness-error');
    errorEl.textContent = error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : String(error);
  }
  clearNotices();

  const observer = new MutationObserver(mutations => {
    const modalRemoved = mutations.some(mutation =>
      Array.from(mutation.removedNodes).some(
        node => node instanceof HTMLElement && node.classList.contains('modal-container')
      )
    );
    if (modalRemoved && !document.querySelector('.modal-container')) showNote(todayPath());
  });
  observer.observe(document.body, { childList: true });

  const submitFromModal = async () => {
    const textarea = document.querySelector<HTMLTextAreaElement>('.nutrition-tracker-food-input');
    if (!textarea) throw new Error('Description textarea not found');
    if (surface === 'food-input-modal') textarea.value = LLM_INPUT;
    textarea.dispatchEvent(new Event('input'));
    const button = document.querySelector<HTMLButtonElement>('.nutrition-tracker-process-button-setting button');
    button?.click();
    await waitFor(() => document.querySelector('.nutrition-tracker-error-message.visible'), 'the error message');
  };

  const openFromCard = async (selector: string) => {
    const host = root.createDiv('harness-card-host');
    host.style.display = 'none';
    host.innerHTML = generateCardLayout([targetEntryFor(state)], settings.nutritionGoals, 'foodlog');
    const button = host.querySelector<HTMLElement>(selector);
    if (!button) throw new Error(`Card button not found: ${selector}`);
    button.click();
  };

  const mountSurface = async () => {
    switch (surface) {
      case 'food-input-modal': {
        plugin.commands['open-food-log-modal'].callback?.();
        await waitFor(
          () => document.querySelector('.nutrition-tracker-process-button-setting button'),
          'the process button'
        );
        if (state === 'long-name') {
          const textarea = document.querySelector<HTMLTextAreaElement>('.nutrition-tracker-food-input');
          if (textarea) {
            textarea.value = entriesFor(state)[0].food;
            textarea.dispatchEvent(new Event('input'));
          }
        }
        if (state === 'llm-error') await submitFromModal();
        return;
      }
      case 'edit-modal':
        await openFromCard('.nutrition-edit-btn');
        await waitFor(() => document.querySelector('.nutrition-tracker-process-button-setting button'), 'the process button');
        if (state === 'llm-error') await submitFromModal();
        return;
      case 'confirm-modal':
        await openFromCard('.nutrition-delete-btn');
        await waitFor(() => document.querySelector('.ntr-confirm-btn'), 'the confirm buttons');
        return;
      case 'settings-tab': {
        const tab = plugin.settingTabs[0];
        tab.display();
        root.createDiv('harness-settings vertical-tab-content-container').appendChild(tab.containerEl);
        return;
      }
      case 'food-log':
        showNote(todayPath());
        return;
      case 'meal-note': {
        const [target] = mealsFor(state, surface);
        showNote(`${settings.mealStoragePath}/${sanitize(target.name)}.md`);
        return;
      }
    }
  };

  if (loaded) {
    try {
      await mountSurface();
    } catch (error) {
      const errorEl = root.createDiv('harness-error');
      errorEl.textContent = error instanceof Error ? error.message : String(error);
    }
  }

  document.body.dataset.harnessReady = 'true';

  return {
    plugin,
    app,
    files: memory.files,
    notices,
    calls,
    unmount() {
      unmounted = true;
      observer.disconnect();
      plugin.unload();
      document.querySelectorAll('.modal-container').forEach(el => el.remove());
      document.body.querySelector('.notice-container')?.remove();
      setRequestUrlHandler(null);
      restoreClock();
      document.body.classList.remove('theme-light', 'theme-dark');
      delete document.body.dataset.harnessReady;
    },
  };
}
