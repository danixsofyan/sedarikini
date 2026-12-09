# Quality bar

Measured, not claimed. Each row lists the command that proves it. "Not run" is a valid status.

Last measured: 2026-12-09

| Target                                         | Status                                 | Evidence (command)              |
| ---------------------------------------------- | -------------------------------------- | ------------------------------- |
| Lint, 0 warnings                               | passing                                | `pnpm lint`                     |
| Format check                                   | passing                                | `pnpm format:check`             |
| Typecheck                                      | passing                                | `pnpm typecheck`                |
| Unit tests                                     | passing (4 database integration tests) | `TEST_DATABASE_URL=… pnpm test` |
| API / e2e checks                               | not run                                |                                 |
| Dependency audit: no high/critical             | passing (1 moderate)                   | `pnpm audit --audit-level high` |
| Secret scan clean (git history)                | passing (working tree)                 | `gitleaks dir .`                |
| No source file > 800 lines                     | passing (largest 405)                  | `wc -l`                         |
| Health endpoint reports the running commit     | not run                                | `curl /api/health`              |
| Request ID in logs                             |                                        |                                 |
| Performance budget (Lighthouse ≥ 95, CWV good) |                                        |                                 |
| Vulnerability assessment / pentest             |                                        |                                 |
| Backup restore tested in the last 30 days      |                                        |                                 |

## Known gaps

| Gap                                    | Risk                                            | Plan                                                               |
| -------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------ |
| No least-privilege app role yet        | App connects as the database owner              | Add a role with per-schema grants before launch (ADR 0001)         |
| No Content-Security-Policy yet         | Injected scripts are not blocked by the browser | Design the CSP with the Meta/TikTok pixels and Midtrans in phase 3 |
| No structured logger or request ID yet | Errors are hard to trace in production          | Add with the first service code in phase 2                         |
