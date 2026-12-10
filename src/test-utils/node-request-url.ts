import { RequestUrlHandler, RequestUrlParam, RequestUrlResponse } from 'obsidian';

export function createNodeRequestUrl(fetchImpl: typeof fetch): RequestUrlHandler {
  return async (request: RequestUrlParam | string): Promise<RequestUrlResponse> => {
    const { url, method, headers, body } = typeof request === 'string' ? { url: request } as RequestUrlParam : request;
    const response = await fetchImpl(url, { method: method ?? 'GET', headers, body: body as any });
    const text = await response.text();
    const responseHeaders: Record<string, string> = {};
    response.headers.forEach((value, key) => {
      responseHeaders[key] = value;
    });
    let json: any;
    try {
      json = JSON.parse(text);
    } catch {
      json = undefined;
    }
    return { status: response.status, headers: responseHeaders, text, json, arrayBuffer: new ArrayBuffer(0) };
  };
}
