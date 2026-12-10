# Quality bar

Measured, not claimed. Each row lists the command that proves it. "Not run" is a valid status.

Last measured: 2026-12-10

| Target                                     | Status                                                                                             | Evidence (command)                                                                      |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Lint, 0 warnings                           | passing                                                                                            | `pnpm lint`                                                                             |
| Format check                               | passing                                                                                            | `pnpm format:check`                                                                     |
| Typecheck                                  | passing                                                                                            | `pnpm typecheck`                                                                        |
| Function size ≤ 50 lines, complexity ≤ 15  | enforced by eslint (errors; `src/components/ui` exempt from the size rule)                         | `pnpm lint` (`max-lines-per-function`, `complexity` in `eslint.config.mjs`)             |
| Duplication < 3%                           | passing (0.15%, 2 clones in one-off import scripts)                                                | `npx jscpd@4 src scripts --min-lines 10 --min-tokens 60 --threshold 3 --gitignore` (CI) |
| Unit tests                                 | passing (52 tests; 6 database integration tests skipped without a DB)                              | `pnpm test`; `TEST_DATABASE_URL=… pnpm test` runs the integration tests (CI)            |
| Coverage ≥ 70% for domain and service code | not run (`@vitest/coverage-v8` is not installed)                                                   | `pnpm vitest run --coverage`                                                            |
| API / e2e checks                           | not run                                                                                            | `curl` against a running instance, per [openapi.yaml](openapi.yaml)                     |
| Dependency audit: no high/critical         | gated in CI                                                                                        | `pnpm audit --audit-level high`                                                         |
| Secret scan clean (git history)            | passing (157 commits); CI scans the full history                                                   | `gitleaks git . --redact --no-banner`                                                   |
| No source file > 800 lines                 | passing (largest `src/components/ui/sidebar.tsx` 686; hand-written `src/core/schema/store.ts` 505) | `git ls-files src scripts tests \| xargs wc -l \| sort -n \| tail -3`                   |
| Health endpoint reports the running commit | not run                                                                                            | `curl https://sedarikini.my.id/api/health`                                              |
| Structured JSON logs                       | in place (pino: `level`, ISO `time`, `service`, redaction)                                         | `src/lib/logger.ts`                                                                     |
| Request ID in logs                         | in place for route handlers (`X-Request-ID` set by `src/proxy.ts`, logged by `handleRouteError`)   | `curl -i /api/health` shows `x-request-id`                                              |
| Performance budget (Lighthouse, CWV good)  | gated in CI (mobile + desktop)                                                                     | `lighthouserc*.json` in CI                                                              |
| Vulnerability assessment / pentest         | not run                                                                                            | Strix or an OWASP ZAP baseline scan against a preview deploy                            |
| Backup restore tested in the last 30 days  | not run                                                                                            | `pg_dump -Fc "$DATABASE_URL" > b.dump && pg_restore -l b.dump`                          |

## Known gaps

| Gap                                        | Risk                                            | Plan                                                                                   |
| ------------------------------------------ | ----------------------------------------------- | -------------------------------------------------------------------------------------- |
| No least-privilege app role yet            | App connects as the database owner              | Add a role with per-schema grants before launch (ADR 0001)                             |
| No coverage provider installed             | The 70% service coverage target is unmeasured   | Add `@vitest/coverage-v8` as a dev dependency and a CI step                            |
| Hero stats are hardcoded                   | "1.500+ pesanan", "4,9" and "10 merek" go stale | Read order count from the database; keep the Shopee rating in store settings           |
| Unused `store.conversations.is_bot_active` | Dead column since the chatbot removal           | Drop it in a migration once the owner approves the destructive change                  |
| "reusable" in product names and copy       | Foreign word in Indonesian copy                 | Kept on purpose: it is the search keyword buyers type; body copy prefers "pakai ulang" |

## Lighthouse throttling

Mobile runs use `throttlingMethod: devtools` instead of the default simulation. On the CI runner the page paints its largest element at first paint (observed LCP equals FCP), but the simulation counts the React bundle that finished before that paint and reports LCP around 2.5 s with large run-to-run variance. DevTools throttling applies the same network and 4x CPU slowdown to a real load, so the budget measures what a slow phone actually sees.

Each URL runs five times and the assertions use the median run. With three runs, total blocking time on the same build ranged from 126 ms to 212 ms on the CI runner, so the median flipped across the 200 ms budget without any code change.
