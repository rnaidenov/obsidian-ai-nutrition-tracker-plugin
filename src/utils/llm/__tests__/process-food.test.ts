import { processFood } from '../index';
import { DEFAULT_SETTINGS } from '../../../types/settings';
import { PluginContext } from '../../../types/plugin-context';
import { installRecording, uninstallRecording } from '../../../test-utils/recordings';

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
    const items = await processFood(makeCtx(), '2 boiled eggs');

    expect(calls).toHaveLength(1);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      food: 'Boiled egg',
      quantity: '2 large',
      calories: 156,
      protein: 12.6,
      carbs: 1.2,
      fat: 10.6,
      emoji: '🥚'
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
