import * as fs from 'fs';
import * as path from 'path';
import { requestUrl, setRequestUrlHandler, RequestUrlParam, RequestUrlResponse } from 'obsidian';

export interface Recording {
  meta: { source: 'hand-written' | 'live'; [key: string]: unknown };
  status: number;
  body: any;
}

export const RECORDINGS_DIR = path.join(__dirname, 'openrouter-recordings');

export function loadRecording(name: string, dir: string = RECORDINGS_DIR): Recording {
  const file = path.join(dir, `${name}.json`);
  if (!fs.existsSync(file)) {
    throw new Error(`Recording not found: ${name}.json (looked in ${dir})`);
  }
  return JSON.parse(fs.readFileSync(file, 'utf8')) as Recording;
}

export function toRequestUrlResponse(recording: Recording): RequestUrlResponse {
  return {
    status: recording.status,
    headers: { 'content-type': 'application/json' },
    text: JSON.stringify(recording.body),
    json: recording.body,
    arrayBuffer: new ArrayBuffer(0)
  };
}

function makeHandler(name: string) {
  const calls: RequestUrlParam[] = [];
  const handler = async (request: RequestUrlParam | string): Promise<RequestUrlResponse> => {
    const param: RequestUrlParam = typeof request === 'string' ? { url: request } : request;
    calls.push(param);
    return toRequestUrlResponse(loadRecording(name));
  };
  return { handler, calls };
}

export function recordedRequestUrl(name: string): { requestFn: typeof requestUrl; calls: RequestUrlParam[] } {
  const { handler, calls } = makeHandler(name);
  return { requestFn: handler as typeof requestUrl, calls };
}

export function installRecording(name: string): RequestUrlParam[] {
  const { handler, calls } = makeHandler(name);
  setRequestUrlHandler(handler);
  return calls;
}

export function uninstallRecording(): void {
  setRequestUrlHandler(null);
}

export function saveRecording(name: string, recording: Recording, dir: string = RECORDINGS_DIR): string {
  const file = path.join(dir, `${name}.json`);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(recording, null, 2) + '\n');
  return file;
}
