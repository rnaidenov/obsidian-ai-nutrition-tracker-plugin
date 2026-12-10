# OpenRouter recordings

The normal test run does not call OpenRouter. It replays the files in this folder.

## Format

Each file is one JSON object with four parts:

- `meta`: where the file came from. `meta.source` is `hand-written` or `live`.
- `status`: the HTTP status code.
- `body`: the response body that OpenRouter returned.

A hand-written file also has `written`, `model`, `description` and `note` in `meta`.

## Files

| File | Request text | What it tests | Source |
|---|---|---|---|
| `text-single-item.json` | 2 boiled eggs | One food item is parsed | hand-written, not from a real call |
| `text-multiple-items.json` | chicken caesar salad and a flat white | Two food items are parsed | hand-written, not from a real call |
| `markdown-fenced.json` | 2 boiled eggs | The parser strips a json code fence | hand-written, not from a real call |
| `invalid-json.json` | 2 boiled eggs | The model answers with prose, so parsing fails | hand-written, not from a real call |
| `empty-choices.json` | 2 boiled eggs | A 200 response with no choices is rejected | hand-written, not from a real call |
| `error-401.json` | 2 boiled eggs | A 401 response is rejected | hand-written, not from a real call |

## How to re-record

1. Copy `.env.example` to `.env`.
2. Set the OpenRouter key in `.env`.
3. Run `OPENROUTER_RECORD=1 npm run test:live`.

A live recording has `meta.source: "live"`.
