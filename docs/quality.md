# Quality bar

Measured, not claimed. Each row lists the command that proves it. "Not run" is a valid status.

Last measured: 2026-12-09

| Target                                     | Status                                 | Evidence (command)              |
| ------------------------------------------ | -------------------------------------- | ------------------------------- |
| Lint, 0 warnings                           | passing                                | `pnpm lint`                     |
| Format check                               | passing                                | `pnpm format:check`             |
| Typecheck                                  | passing                                | `pnpm typecheck`                |
| Unit tests                                 | passing (4 database integration tests) | `TEST_DATABASE_URL=… pnpm test` |
| API / e2e checks                           | not run                                |                                 |
| Dependency audit: no high/critical         | passing (1 moderate)                   | `pnpm audit --audit-level high` |
| Secret scan clean (git history)            | passing (working tree)                 | `gitleaks dir .`                |
| No source file > 800 lines                 | passing (largest 405)                  | `wc -l`                         |
| Health endpoint reports the running commit | not run                                | `curl /api/health`              |
| Request ID in logs                         |                                        |                                 |
| Performance budget (Lighthouse, CWV good)  | gated in CI (mobile + desktop)         | `lighthouserc*.json` in CI      |
| Vulnerability assessment / pentest         |                                        |                                 |
| Backup restore tested in the last 30 days  |                                        |                                 |

## Known gaps

| Gap                                    | Risk                                   | Plan                                                       |
| -------------------------------------- | -------------------------------------- | ---------------------------------------------------------- |
| No least-privilege app role yet        | App connects as the database owner     | Add a role with per-schema grants before launch (ADR 0001) |
| No structured logger or request ID yet | Errors are hard to trace in production | Add with the first service code in phase 2                 |

## Lighthouse throttling

Mobile runs use `throttlingMethod: devtools` instead of the default simulation. On the CI runner the page paints its largest element at first paint (observed LCP equals FCP), but the simulation counts the React bundle that finished before that paint and reports LCP around 2.5 s with large run-to-run variance. DevTools throttling applies the same network and 4x CPU slowdown to a real load, so the budget measures what a slow phone actually sees.

Each URL runs five times and the assertions use the median run. With three runs, total blocking time on the same build ranged from 126 ms to 212 ms on the CI runner, so the median flipped across the 200 ms budget without any code change.
