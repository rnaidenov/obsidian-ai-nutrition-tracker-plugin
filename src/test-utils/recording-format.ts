import type { RequestUrlResponse } from 'obsidian';

export interface Recording {
  meta: { source: 'hand-written' | 'live'; [key: string]: unknown };
  status: number;
  body: any;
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
