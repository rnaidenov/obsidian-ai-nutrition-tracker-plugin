import { DEFAULT_SETTINGS, PluginSettings } from '../src/types/settings';
import { FoodLogEntry, Meal } from '../src/types/nutrition';
import { createMeal } from '../src/utils/meal/meal-operations';
import { Recording } from '../src/test-utils/recording-format';
import textSingleItem from '../src/test-utils/openrouter-recordings/text-single-item.json';
import error401 from '../src/test-utils/openrouter-recordings/error-401.json';

export const SURFACES = [
  'food-input-modal',
  'edit-modal',
  'confirm-modal',
  'settings-tab',
  'food-log',
  'meal-note',
] as const;

export const STATES = ['empty-day', 'full-day', 'long-name', 'llm-error'] as const;

export const THEMES = ['light', 'dark'] as const;

export type SurfaceId = (typeof SURFACES)[number];
export type StateId = (typeof STATES)[number];
export type ThemeId = (typeof THEMES)[number];
export type RecordingName = 'text-single-item' | 'error-401';

export const RECORDINGS: Record<RecordingName, Recording> = {
  'text-single-item': textSingleItem as Recording,
  'error-401': error401 as Recording,
};

export const RECORDING_NAME: Record<StateId, RecordingName> = {
  'empty-day': 'text-single-item',
  'full-day': 'text-single-item',
  'long-name': 'text-single-item',
  'llm-error': 'error-401',
};

export const LLM_INPUT = '2 boiled eggs';

export const LONG_FOOD_NAME =
  'Slow-roasted free-range chicken thigh with lemon, garlic, rosemary and a generous side of seasonal roasted vegetables';

export const LONG_MEAL_NAME =
  'Grandmas big Sunday family lunch with roast chicken potatoes gravy and seasonal vegetables';

const at = (hour: number, minute: number): string => new Date(2026, 11, 10, hour, minute, 0).toISOString();

export const SAMPLE_ENTRY: FoodLogEntry = {
  id: 'entry_harness_sample',
  food: 'Boiled egg',
  quantity: '2 boiled eggs',
  calories: 156,
  protein: 12.6,
  carbs: 1.2,
  fat: 10.6,
  emoji: '🥚',
  timestamp: at(9, 0),
};

const FULL_DAY_ENTRIES: FoodLogEntry[] = [
  { id: 'entry_harness_1', food: 'Greek yogurt with honey', quantity: '200 g', calories: 190, protein: 17, carbs: 22, fat: 4.5, emoji: '🥣', timestamp: at(8, 0) },
  { id: 'entry_harness_2', food: 'Americano with oat milk', quantity: '1 cup', calories: 35, protein: 1, carbs: 4, fat: 1.5, emoji: '☕', timestamp: at(9, 30) },
  { id: 'entry_harness_3', food: 'Chicken caesar salad', quantity: '1 bowl', calories: 480, protein: 38, carbs: 18, fat: 28, emoji: '🥗', timestamp: at(12, 15) },
  { id: 'entry_harness_4', food: 'Banana', quantity: '1 medium', calories: 105, protein: 1.3, carbs: 27, fat: 0.4, emoji: '🍌', timestamp: at(15, 45) },
  { id: 'entry_harness_5', food: 'Salmon with rice and broccoli', quantity: '1 plate', calories: 620, protein: 42, carbs: 58, fat: 22, emoji: '🍣', timestamp: at(19, 0) },
  { id: 'entry_harness_6', food: 'Dark chocolate', quantity: '30 g', calories: 170, protein: 2, carbs: 13, fat: 12, emoji: '🍫', timestamp: at(21, 0) },
];

const LONG_NAME_ENTRY: FoodLogEntry = {
  id: 'entry_harness_long',
  food: LONG_FOOD_NAME,
  quantity: '1 large plate (about 450 g)',
  calories: 740,
  protein: 52,
  carbs: 38,
  fat: 41,
  emoji: '🍗',
  timestamp: at(13, 10),
};

const SERVING = { type: 'serving', amount: 1, label: 'per serving' } as const;

const meal = (id: string, name: string, items: Meal['items']): Meal =>
  createMeal(id, name, items, SERVING);

export function settingsFor(state: StateId): PluginSettings {
  const base: PluginSettings = {
    ...DEFAULT_SETTINGS,
    nutritionGoals: { ...DEFAULT_SETTINGS.nutritionGoals },
    appearance: { ...DEFAULT_SETTINGS.appearance },
    dataVersion: 3,
    openRouterApiKey: 'harness-fake-key',
  };
  if (state === 'empty-day') return base;
  return {
    ...base,
    nutritionGoals: { calories: 2200, protein: 160, carbs: 220, fat: 70 },
    useCustomModel: true,
    customModelName: 'anthropic/claude-3.5-sonnet',
  };
}

export function entriesFor(state: StateId): FoodLogEntry[] {
  if (state === 'empty-day') return [];
  if (state === 'long-name') return [{ ...LONG_NAME_ENTRY }];
  return FULL_DAY_ENTRIES.map(entry => ({ ...entry }));
}

export function mealsFor(state: StateId, surface: SurfaceId): Meal[] {
  if (state === 'empty-day') {
    return surface === 'meal-note' ? [meal('meal_harness_empty', 'Empty meal', [])] : [];
  }
  if (state === 'long-name') {
    return [
      meal('meal_harness_long', LONG_MEAL_NAME, [
        { id: 'entry_harness_meal_long', food: LONG_MEAL_NAME, quantity: '1 plate', calories: 820, protein: 55, carbs: 70, fat: 34, emoji: '🍗' },
      ]),
    ];
  }
  return [
    meal('meal_harness_1', 'Chicken rice bowl', [
      { id: 'entry_harness_m1_1', food: 'Grilled chicken breast', quantity: '150 g', calories: 248, protein: 46, carbs: 0, fat: 5.4, emoji: '🍗' },
      { id: 'entry_harness_m1_2', food: 'Steamed white rice', quantity: '180 g', calories: 234, protein: 4.4, carbs: 51, fat: 0.4, emoji: '🍚' },
      { id: 'entry_harness_m1_3', food: 'Steamed broccoli', quantity: '100 g', calories: 35, protein: 2.4, carbs: 7, fat: 0.4, emoji: '🥦' },
    ]),
    meal('meal_harness_2', 'Overnight oats', [
      { id: 'entry_harness_m2_1', food: 'Rolled oats with almond milk', quantity: '1 jar', calories: 310, protein: 11, carbs: 48, fat: 8, emoji: '🥣' },
    ]),
  ];
}

export function targetEntryFor(state: StateId): FoodLogEntry {
  if (state === 'empty-day') return { ...SAMPLE_ENTRY };
  return entriesFor(state)[0];
}
