# Parity baseline (v3)

This baseline was taken on 2026-12-10 on branch `v3` at commit `a7bc6705e53c3ffd250b1b2692dd81b227127629`. It was taken before any 3.0.0 change. The tools were Node `v26.10.0` and npm `11.19.1`.

Results:

- `npm test`: 11 suites, 92 tests, 9 snapshots, all passed.
- `npm run build`: passed (`tsc -noEmit -skipLibCheck` and esbuild production).

## Suites

| Suite | Tests | Parity suite |
|---|---|---|
| `__mocks__/__tests__/obsidian.test.ts` | 5 | no |
| `src/utils/__tests__/content-parser.test.ts` | 6 | no |
| `src/utils/__tests__/layout-generator.test.ts` | 23 | no |
| `src/utils/__tests__/marker-region.test.ts` | 6 | no |
| `src/utils/food-log/__tests__/food-log-storage.test.ts` | 10 | yes |
| `src/utils/food-log/__tests__/manager.test.ts` | 5 | no |
| `src/utils/food-log/__tests__/migrate-to-v3.test.ts` | 7 | yes |
| `src/utils/legacy/__tests__/parser.test.ts` | 8 | yes |
| `src/utils/meal/__tests__/manager.test.ts` | 9 | no |
| `src/utils/meal/__tests__/meal-operations.test.ts` | 3 | no |
| `src/utils/meal/__tests__/meal-storage.test.ts` | 10 | yes |

The existing migration and storage tests are the parity suite. They are the 4 files marked "yes". Together they hold 35 tests.

## How to compare

1. Run `npm test`.
2. Check that the 4 parity suites pass with at least the counts in the table.
3. If a count changes, add a line to the PR that says why.
