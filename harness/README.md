# Harness

## What it is

The harness is one web page. It mounts the real plugin UI (`main.ts` and `src/ui/`) on a fake Obsidian API. The fake API is `harness/obsidian-shim.ts`. The page uses fixed sample data.

LLM calls replay the recordings in `src/test-utils/openrouter-recordings/`. The page makes no network call to OpenRouter.

## Start

Run this command:

```bash
npm run harness
```

It prints `Harness ready: http://127.0.0.1:5174/?surface=food-log&state=full-day&theme=light`.

Use another port with `HARNESS_PORT`:

```bash
HARNESS_PORT=5180 npm run harness
```

`npm run harness:build` builds `harness/dist/` once, without a server.

## URL parameters

| Parameter | Allowed values | Default |
|---|---|---|
| `surface` | `food-input-modal`, `edit-modal`, `confirm-modal`, `settings-tab`, `food-log`, `meal-note` | `food-log` |
| `state` | `empty-day`, `full-day`, `long-name`, `llm-error` | `full-day` |
| `theme` | `light`, `dark` | `light` |
| `toolbar` | `0` hides the toolbar. Any other value shows it. | shown |

An unknown value shows an error on the page. The error lists the valid ids.

## Surfaces

| Surface | What it shows |
|---|---|
| `food-input-modal` | The modal that opens from the `open-food-log-modal` command. The user types a food description here. |
| `edit-modal` | The same modal, opened with the edit button of a food card. |
| `confirm-modal` | The confirm dialog that opens with the delete button of a food card. |
| `settings-tab` | The plugin settings tab. |
| `food-log` | The food log note of the day, as a rendered note. |
| `meal-note` | The first saved meal, as a rendered meal note. |

## States

The fixed clock is 2026-12-10 12:30 local time.

| State | Sample data |
|---|---|
| `empty-day` | 0 food log entries. 0 saved meals, except `meal-note`, which shows one empty meal. Default settings, with the default goals (2000 kcal). |
| `full-day` | 6 food log entries. 2 saved meals. Goals 2200 kcal, 160 g protein, 220 g carbs, 70 g fat. A custom model is on. |
| `long-name` | 1 food log entry with a very long food name. 1 saved meal with a very long name. On `food-input-modal`, the long food name fills the textarea. |
| `llm-error` | The same data as `full-day`. The LLM call replays the 401 recording `error-401.json`. |

On `food-input-modal` and `edit-modal`, `llm-error` submits "2 boiled eggs". The page then shows the error message. On the other surfaces, `llm-error` is the same as `full-day`.

All other states replay the recording `text-single-item.json`.

## Get a screenshot of one surface in one state

1. Start the harness in the background, and open the page in the cmux browser:

   ```bash
   npm run harness &
   CMUX=/Applications/cmux.app/Contents/Resources/bin/cmux
   $CMUX browser open 'http://127.0.0.1:5174/?surface=edit-modal&state=llm-error&theme=dark&toolbar=0'
   # prints: OK surface=surface:<id> ...
   ```

2. Wait until the page is ready:

   ```bash
   $CMUX browser surface:<id> wait --selector 'body[data-harness-ready="true"]' --timeout-ms 10000
   ```

3. Take the screenshot:

   ```bash
   $CMUX browser surface:<id> screenshot --out evidence/edit-modal-llm-error-dark.png
   ```

4. For the next state, use `goto <url>` on the same surface. Do not open a new pane per page.
5. Check for script errors with `$CMUX browser surface:<id> errors list`.

Outside cmux, any browser works. Open the URL. Wait for `body[data-harness-ready="true"]`. Take the screenshot.

## Tests

`npm test` runs the harness tests in the `harness` jest project (jsdom). The test files are in `harness/__tests__/`:

- `obsidian-shim.test.ts` tests the fake Obsidian API.
- `mount.test.ts` mounts every surface in every state. It also tests the recorded LLM call.
- `theme.test.ts` and `theme-css.test.ts` test the theme classes and the CSS variables.
- `bundle.test.ts` tests that the bundle uses the same source files as the plugin, with no copy of the UI.
- `readme.test.ts` tests that this file lists every id.

## Themes

`theme=light` sets the class `theme-light` on `<body>`. `theme=dark` sets `theme-dark`. The color variables come from `harness/obsidian-colors.md`. The semantic mapping (for example `--background-primary`) is an assumption. The Obsidian docs do not list it.

## Limits

The harness proves layout and flow. It does not prove the look or the behavior inside real Obsidian.

- The Obsidian base CSS (modal, setting rows, toggles) is an approximation in `harness/harness.css`.
- Popovers (meal suggest and folder suggest) and file pickers work only as far as the shim fakes them.
- Rado tests in real Obsidian before a release.

## Add a surface or a state

1. Add the id to `SURFACES` or `STATES` in `harness/fixtures.ts`.
2. Add the data and the mount case in `harness/app.ts`.
3. Add the id to the tables in this file.

The tests read the ids from `fixtures.ts`. They fail if a new id is missing here.
