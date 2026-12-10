# Obsidian default theme colors

Source: https://docs.obsidian.md/Reference/CSS+variables/Foundations/Colors (fetched 2026-12-10).

| Variable | Light | Dark |
|---|---|---|
| --color-base-00 | #ffffff | #1c1c1c |
| --color-base-05 | #fcfcfc | #212121 |
| --color-base-10 | #fafafa | #232323 |
| --color-base-20 | #f6f6f6 | #282828 |
| --color-base-25 | #efefef | #2e2e2e |
| --color-base-30 | #e4e4e4 | #333333 |
| --color-base-35 | #dadada | #3f3f3f |
| --color-base-40 | #bdbdbd | #555555 |
| --color-base-50 | #ababab | #666666 |
| --color-base-60 | #707070 | #999999 |
| --color-base-70 | #5c5c5c | #b3b3b3 |
| --color-base-100 | #222222 | #dadada |
| --color-red | #e93147 | #fb464c |
| --color-orange | #ec7500 | #e9973f |
| --color-yellow | #e0ac00 | #e0de71 |
| --color-green | #08b94e | #44cf6e |

Accent (both themes): `--accent-h` 258, `--accent-s` 88%, `--accent-l` 66%.

## Assumed, not from the docs

The page does not list these values. The harness sets them by assumption.

- `--color-accent` is `hsl(var(--accent-h), var(--accent-s), var(--accent-l))`.
- `--color-accent-1` is the accent with hue -3, saturation x1.02 and lightness x1.15.
- `--color-accent-2` is the accent with hue -5, saturation x1.05 and lightness x1.29.
- `--color-accent-rgb` is `138, 92, 245`. This is the RGB of the accent.
- `--background-primary` is `--color-base-00`.
- `--background-secondary` is `--color-base-20`.
- `--background-modifier-border` is `--color-base-30`.
- `--background-modifier-border-hover` is `--color-base-35`.
- `--background-modifier-hover` is `rgba(0, 0, 0, 0.075)` in light and `rgba(255, 255, 255, 0.075)` in dark.
- `--text-normal` is `--color-base-100`.
- `--text-muted` is `--color-base-70`.
- `--text-faint` is `--color-base-50`.
- `--text-accent` is `--color-accent`.
- `--text-on-accent` is `#ffffff`.
- `--interactive-normal` is `--color-base-00` in light and `--color-base-35` in dark.
- `--interactive-hover` is `--color-base-10` in light and `--color-base-40` in dark.
- `--interactive-accent` is `--color-accent`.
- `--interactive-accent-hover` is `--color-accent-1`.
- `--font-interface` is a system sans-serif stack.
- `--font-text` is `--font-interface`.
