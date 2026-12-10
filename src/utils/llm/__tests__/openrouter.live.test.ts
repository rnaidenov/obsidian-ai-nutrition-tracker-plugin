import * as path from 'path';
import { setRequestUrlHandler } from 'obsidian';
import { processFood } from '../index';
import { DEFAULT_SETTINGS } from '../../../types/settings';
import { PluginContext } from '../../../types/plugin-context';
import { loadDotEnv } from '../../../test-utils/env';
import { createNodeRequestUrl } from '../../../test-utils/node-request-url';
import { saveRecording } from '../../../test-utils/recordings';

loadDotEnv(path.join(__dirname, '../../../../.env'));

describe('OpenRouter live', () => {
  let last: { status: number; body: any } | undefined;

  beforeAll(() => {
    if (!process.env.OPENROUTER_API_KEY) {
      throw new Error(
        'OPENROUTER_API_KEY is missing: copy .env.example to .env and set the key. npm run test:live makes real, paid calls.'
      );
    }
    const nodeRequestUrl = createNodeRequestUrl(fetch);
    setRequestUrlHandler(async (request) => {
      const response = await nodeRequestUrl(request);
      last = { status: response.status, body: response.json };
      return response;
    });
  });

  afterAll(() => {
    setRequestUrlHandler(null);
  });

  it('analyses a text description', async () => {
    const model = process.env.OPENROUTER_MODEL || DEFAULT_SETTINGS.llmModel;
    const ctx = {
      settings: {
        ...DEFAULT_SETTINGS,
        openRouterApiKey: process.env.OPENROUTER_API_KEY,
        useCustomModel: true,
        customModelName: model
      }
    } as unknown as PluginContext;

    const items = await processFood(ctx, '2 boiled eggs');

    expect(items.length).toBeGreaterThanOrEqual(1);
    for (const item of items) expect(item.calories).toBeGreaterThan(0);

    if (process.env.OPENROUTER_RECORD === '1' && last) {
      const file = saveRecording('text-single-item', {
        meta: { source: 'live', recorded: new Date().toISOString(), model, description: '2 boiled eggs' },
        status: last.status,
        body: last.body
      });
      console.log(`Recording saved: ${file}`);
    }
  }, 60000);
});
