import { processFood } from '../index';
import { DEFAULT_SETTINGS } from '../../../types/settings';
import { PluginContext } from '../../../types/plugin-context';
import { installRecording, loadRecording, uninstallRecording } from '../../../test-utils/recordings';

const makeCtx = (openRouterApiKey = 'test-key') =>
  ({ settings: { ...DEFAULT_SETTINGS, openRouterApiKey } }) as unknown as PluginContext;

describe('processFood with recorded responses', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    uninstallRecording();
    jest.restoreAllMocks();
  });

  it('parses a single item', async () => {
    const calls = installRecording('text-single-item');
    const recorded = JSON.parse(loadRecording('text-single-item').body.choices[0].message.content).items[0];
    const items = await processFood(makeCtx(), '2 boiled eggs');

    expect(calls).toHaveLength(1);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      food: recorded.food.trim(),
      quantity: recorded.quantity.trim(),
      calories: Math.round(recorded.calories * 10) / 10,
      protein: Math.round(recorded.protein * 10) / 10,
      carbs: Math.round(recorded.carbs * 10) / 10,
      fat: Math.round(recorded.fat * 10) / 10
    });
  });

  it('parses multiple items', async () => {
    installRecording('text-multiple-items');
    const items = await processFood(makeCtx(), 'chicken caesar salad and a flat white');
    expect(items.map((i) => i.food)).toEqual(['Chicken Caesar salad', 'Flat white']);
  });

  it('parses a markdown-fenced response', async () => {
    installRecording('markdown-fenced');
    const items = await processFood(makeCtx(), '2 boiled eggs');
    expect(items).toHaveLength(1);
    expect(items[0].food).toBe('Boiled egg');
  });

  it('rejects a response that is not JSON', async () => {
    installRecording('invalid-json');
    await expect(processFood(makeCtx(), '2 boiled eggs')).rejects.toThrow('Failed to parse nutrition data');
  });

  it('rejects an empty API key without a request', async () => {
    const calls = installRecording('text-single-item');
    await expect(processFood(makeCtx(''), '2 boiled eggs')).rejects.toThrow('OpenRouter API key not configured');
    expect(calls).toEqual([]);
  });

  it('blocks the network when no recording is installed', async () => {
    await expect(processFood(makeCtx(), '2 boiled eggs')).rejects.toThrow('Network call blocked in tests');
  });
});
