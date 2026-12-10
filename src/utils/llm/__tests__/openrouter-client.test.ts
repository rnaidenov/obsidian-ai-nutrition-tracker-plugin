import { sendOpenRouterRequest, OpenRouterConfig } from '../openrouter-client';
import { loadRecording, recordedRequestUrl } from '../../../test-utils/recordings';

const config: OpenRouterConfig = {
  apiKey: 'test-key',
  model: 'google/gemini-2.5-flash',
  messages: [{ role: 'user', content: '2 boiled eggs' }]
};

describe('sendOpenRouterRequest', () => {
  it('sends the expected POST request', async () => {
    const { requestFn, calls } = recordedRequestUrl('text-single-item');
    await sendOpenRouterRequest(config, requestFn);

    expect(calls).toHaveLength(1);
    const call = calls[0];
    expect(call.url).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect(call.method).toBe('POST');
    expect(call.headers?.Authorization).toBe('Bearer test-key');
    expect(call.headers?.['Content-Type']).toBe('application/json');
    expect(JSON.parse(call.body as string)).toEqual({
      model: 'google/gemini-2.5-flash',
      messages: config.messages,
      response_format: { type: 'json_object' },
      max_tokens: 1000,
      temperature: 0.3
    });
  });

  it('uses explicit max tokens and keeps a temperature of 0', async () => {
    const { requestFn, calls } = recordedRequestUrl('text-single-item');
    await sendOpenRouterRequest({ ...config, maxTokens: 50, temperature: 0 }, requestFn);

    const body = JSON.parse(calls[0].body as string);
    expect(body.max_tokens).toBe(50);
    expect(body.temperature).toBe(0);
  });

  it('returns the recorded body', async () => {
    const { requestFn } = recordedRequestUrl('text-single-item');
    const data = await sendOpenRouterRequest(config, requestFn);
    expect(data).toEqual(loadRecording('text-single-item').body);
  });

  it('rejects on a 401 response', async () => {
    const { requestFn } = recordedRequestUrl('error-401');
    await expect(sendOpenRouterRequest(config, requestFn)).rejects.toThrow('OpenRouter API error: 401');
  });

  it('rejects when choices is empty', async () => {
    const { requestFn } = recordedRequestUrl('empty-choices');
    await expect(sendOpenRouterRequest(config, requestFn)).rejects.toThrow(
      'Invalid response format from OpenRouter API'
    );
  });
});
