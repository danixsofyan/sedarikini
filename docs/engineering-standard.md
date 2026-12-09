<!-- Copied from engineering-standard v1.2 on 2026-12-09. Edit the global standard, then run scripts/adopt.sh <project> <stacks> --update. Project-specific rules belong in AGENTS.md. -->

# Engineering Standard

**Version 1.2 · 2026-12-03**

This is the default standard for every project I start. A project may tighten a rule, or turn one off by recording an ADR. It may never loosen a rule silently.

It is distilled from the JumpaPay engineering standard (GTP framework: NIST CSF 2.0 + DevSecOps, OWASP ASVS L2, Google and Stripe engineering practices) with everything payment-, cluster-, or company-specific removed. Stack details live in `stacks/` (`go.md`, `nextjs.md`, `postgres.md`).

Status words used below:

- **MUST**: required. A violation blocks merge.
- **SHOULD**: the default. Deviating needs a reason in the PR or an ADR.
- **MAY**: optional.

---

## 0. Rules for AI coding agents

Every AI agent working in a project that adopts this standard **MUST**:

1. Read the project's `AGENTS.md` and the standard it links before writing any code. Re-read them at the start of every session, including after context compaction.
2. Stop and ask when a request conflicts with this standard, for example "hardcode this key", "skip the tests", or "force-push to main". Do not silently deviate. Do not silently comply either.
3. Prove claims by running the check. "Lint passes", "tests pass", "deployed", and "no vulnerabilities" are statements about command output, not intentions. Quote the command.
4. Follow the commit rules in §2 exactly. Add no `Co-Authored-By` trailers or AI attribution unless the project says otherwise.
5. Never run destructive or outward-facing actions without explicit approval in the conversation. This covers force-push, dropping data, rotating production secrets, publishing, and sending messages.
6. Keep secrets out of chat, logs, commits, and URLs. When a secret appears in the conversation, use it only for its stated purpose and recommend rotation afterwards. Read OTPs and passwords into a temp file (mode 600), pass them by file or variable, never print them, and delete the file when done.
7. Before designing tables, ask "Is this a PT APi project?" unless the path or repository makes it obvious, then apply the table-prefix rule in §6.
8. **Browser QA:**
   - Never touch, navigate, reload, or close the user's own browser tabs. Open your own tab, work only there, and close only that tab.
   - On a memory-constrained laptop, run one browser agent at a time.

### Session continuity (compaction and agent handover)

Context is lost when a conversation is compacted, a session is resumed or cleared, or a different agent takes over. Work must survive all of these:

1. **The handoff file.** Every project keeps `.agents/HANDOFF.md` (gitignored), with these sections: Current goal, Done (verified), In progress, Next steps, Decisions and constraints, Gotchas, and How to verify.
2. **Read before acting.** At the start of every session, and after every compaction, resume, or handover, the agent MUST first:
   - read `AGENTS.md`, the engineering standard, its persistent memory index and the memory files relevant to the project, and `.agents/HANDOFF.md`;
   - check the git log and status;
   - continue from "Next steps".
     It does not redo verified work, and it does not re-ask decisions that are already recorded.
3. **Write as you go.** The agent updates the handoff after each milestone, before a long-running command, and before it stops. It does not wait for compaction, because compaction gives no warning. Each entry records verified facts with their proof and the user's latest instruction, quoted.
4. **Durable knowledge leaves the handoff.**
   - Facts that stay true belong in the agent's persistent memory, or in `AGENTS.md`, an ADR, or the docs when they concern the project.
   - The handoff holds only the current state of work.
5. **Enforce it with the harness.** For Claude Code, `.claude/settings.json` runs `.claude/hooks/session-context.sh` on every `SessionStart` (startup, resume, clear, and compact). The hook injects these instructions, the handoff, and the git state into the new context. For other agents, start each session with: "Read AGENTS.md and .agents/HANDOFF.md, then continue."
6. **Memory hygiene.** Memory must be verified before it is relied on: a remembered file, flag, or command may have changed. When a memory turns out wrong, correct or delete it in the same session.

## 1. Quick reference

### Never

```
✗ Hardcode secrets, API keys, passwords, or tokens in source code
✗ Commit .env files, database dumps, production logs, or exports with real tokens
✗ Expose stack traces or internal errors in API responses
✗ Store passwords with anything but argon2id or bcrypt (cost ≥ 12)
✗ Leave console.log or fmt.Println debugging in production code (use the structured logger)
✗ Write logs to files from inside the app (stdout only, 12-factor)
✗ Swallow errors (empty catch, `_ =` in Go)
✗ Store money as FLOAT (use NUMERIC(18,2) or integer minor units)
✗ Use OFFSET pagination on tables that grow without bound (use keyset/cursor)
✗ Hardcode business values (prices, fees, regions, plans, brand) that belong in the database
✗ Fall back silently on required configuration (`process.env.X || "default"` in production)
✗ Render user HTML without sanitizing it
✗ Push or force-push directly to protected branches; deploy outside CI/CD
✗ Run a production build on a developer laptop when CI can build it
✗ Use non-English identifiers, file names, log messages, or comments (user-facing text may use the product's language)
✗ Use `any`, `@ts-ignore`, or an `eslint-disable` without a written reason
✗ Call hooks conditionally or set state during render
✗ Copy and paste logic; extract it once and reuse it
```

### Always

```
✓ .env.example lists exactly the variables the code reads (no stale ones)
✓ Conventional Commits, English, imperative
✓ Authentication and authorization on every endpoint, ownership checked from the session
✓ Validate every input on the server with a schema (whitelist, not blacklist)
✓ A health endpoint that reports the running commit
✓ A request ID created at the edge and carried through logs and outbound calls
✓ CHANGELOG.md updated on every release; SemVer annotated tags
✓ Architecture decisions recorded as ADRs in docs/adr/
✓ CI green before merge: lint, format check, typecheck, tests, secret scan, dependency audit
✓ Daily backups with a restore actually tested every month
```

## 2. Git and version control

### Branches

- Branch names are lowercase with hyphens: `feature/{issue}-{short-desc}`, `fix/…`, `hotfix/…`, `chore/…`, `docs/…`, `release/{version}`. Use the issue number when there is one.
- One branch, one concern. Delete merged branches within 7 days.
- Tiers: solo or OSS projects SHOULD use `main` plus preview deployments. Teams with environments use `development → staging → main`, and promotion happens only through PRs.
- Protected branches (`main`, plus `staging` when it exists) MUST have: required status checks, branch up to date before merge, no force-push, no deletion. Teams also require one approving review with stale approvals dismissed.

### Commits

Format `<type>(<scope>): <subject>`.

- Types: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `chore`, `ci`, `style`, `revert`.
- The subject is imperative and lowercase, has no trailing period, is at most 72 characters, and is in English.
- No vague subjects ("WIP", "update", "fix bug"). The body explains _why_ when it is not obvious.
- One feature per commit. History stays readable as a list of features.

### Pull requests

- The title follows Conventional Commits. Each PR covers one concern and SHOULD stay ≤ 400 changed lines.
- Use the PR template (`templates/pull_request_template.md`): summary, type of change, how to test, checklist, related issue, and screenshots for UI.
- The reviewer checks logic, secrets, swallowed errors, logging on critical paths, authorization, and migrations.
- Ping the reviewer after 3 idle days.

### Releases

- SemVer. Use annotated tags: `git tag -a vX.Y.Z -m "release: vX.Y.Z"`.
- `CHANGELOG.md` uses Keep a Changelog: `## [x.y.z] - YYYY-MM-DD` with Added, Changed, Fixed, Security, and Removed sections.

### Secrets in git

- No hardcoded environment values or credentials anywhere in the repository: not as code defaults (`envDefault`, `?? "..."`, `const defaultPassword`), not in `.env*`, docs, scripts, CI files, or tests that reuse real values. Secrets come only from the runtime environment or the secret manager, and a required secret fails hard at startup.
- Assume a leaked credential cannot be rotated. If one reaches git history, purge it from every commit (`git filter-repo --replace-text`) before anything is pushed, then expire the reflog and gc. Rotation, when possible, is in addition to the purge, not instead of it.
- Secret scanners miss plain passwords. Before a push, also search the history for known values and for patterns such as `PASSWORD=`, `SECRET=`, `_KEY=`, and DSNs with an inline password.

- Install a gitleaks pre-commit hook (`gitleaks git --pre-commit --staged`), and run gitleaks in CI.
- When a secret leaks: **revoke it first**, then rotate it everywhere it is used, invalidate sessions if relevant, clean the history with `git filter-repo`, and audit access logs.

## 3. Code

### General

- Name things for what they are, in English, following the language's conventions (Go: `MixedCaps`, exported `PascalCase`; TypeScript: `camelCase` values, `PascalCase` types and components, `SCREAMING_SNAKE` constants). Avoid ad-hoc abbreviations. Only strings shown to users may be in the product's language; keep them in one place per feature (constants or locale files).
- **Clean architecture.** Dependencies point inward: transport (HTTP handlers, route handlers, UI) → application services (use cases) → domain (types, rules) ← infrastructure (repositories, external clients) behind interfaces owned by the inner layer. Handlers parse, validate, call one service, and map the result; they hold no business rules or SQL. Services hold no HTTP or framework types.
- **No duplication.** Logic that appears twice is extracted before a third copy. Run a duplication check (Sonar duplications < 3% on new code, or `jscpd`/`dupl`) in CI.
- **Small units.** Functions stay below cognitive complexity 15 (Sonar `S3776`) and around 50 lines. A component or module that mixes data loading, state, and rendering for several concerns is split by concern.
- **Order of work.** Make the code follow the architecture first, then run the full test suite once, then run the quality gates (Sonar, DefectDojo). Fixing gate findings on code that is about to be restructured is waste, and so is running the full suite twice on the same tree. During a refactor run only the tests of the files you touch.
- **Clean architecture checklist** (every change is reviewed against it):
  - Handler or route: parse, validate, call one use case, map the result. No SQL, no business rules, no direct database pool.
  - Service: business rules only; no HTTP, framework, or UI types. Depends on interfaces it owns.
  - Repository: persistence only, behind an interface; returns domain types.
  - Frontend page: a data hook (fetching, mutations, state) plus presentational components; a component renders and does not fetch.
  - Shared logic lives once (helpers, hooks, API client); a second copy is extracted before a third appears.
  - Limits: files < 800 lines, functions < 50 lines and cognitive complexity ≤ 15, components < 300 lines.
- **Lint is a gate.** Linters run with zero warnings allowed (`--max-warnings 0`, `golangci-lint` 0 issues). A rule is relaxed only by an ADR; a single suppression carries a reason on the same line.
- Files SHOULD stay under **800 lines**. Generated files are exempt. When the same large file exists in several apps, remove the duplication before splitting.
- No dead code and no commented-out code. Delete it; git remembers.
- **Comments.** No comments by default. The code says _what_; the _why_ goes in commit messages, PR descriptions, and ADRs. When a comment is unavoidable it is short, in English, and only one of:
  - a non-obvious external constraint, such as a vendor quirk or a spec requirement;
  - a workaround, written as `WORKAROUND: … (see #issue)`;
  - an annotation a tool needs (API doc generators such as swag, compiler or linter directives).
- **Configuration fails hard.** Parse and validate all environment variables at startup with a schema. Required values throw in production. A development default is allowed only when it is explicitly scoped to development, and the build phase stays silent so an image can be built without secrets.
- Values compiled into the client at build time (such as `NEXT_PUBLIC_*`) are fixed per build and cannot differ per tenant or environment at runtime. Treat them as such.
- Business values live in the database or in settings, and are editable without a deploy. Use cache-aside and invalidate on write.

### Errors and logging

- Never return internal errors to clients. Log them with context; respond with a generic message and a stable error code.
- Logs are structured JSON on stdout. Every line carries `level`, ISO-8601 `time`, `service`, and `request_id`, plus `user_id` and `duration_ms` where known.
- Redact passwords, tokens, API keys, cookies, and `Authorization` headers in the logger configuration, not by hand at each call site.
- Levels: DEBUG never runs in production. INFO records state changes, WARN records recoverable anomalies, ERROR records failed operations, and FATAL is used only at startup.
- Request IDs: read `X-Request-ID` or generate one at the edge, echo it in the response, and forward it on outbound calls.

### Validation lessons (learned the hard way)

- Schema libraries with defaults: an update schema MUST NOT inject defaults into omitted fields. In zod 4, `.default()` still applies inside `.partial()`. Build update schemas from a base without defaults. Keep a test that proves an omitted field stays omitted.
- Validate IDs in path parameters (for example as UUIDs) so malformed input becomes a 400, not a database error and a 500.
- Map unique violations (Postgres `23505`) to 409 everywhere.
- New format rules (a 16-digit national ID, past-only dates) apply only to new or changed values. Migrated, imported, or OCR data that predates the rule keeps loading and saving unchanged. Model real exceptions explicitly (foreign citizens, passports) instead of forcing them through the rule.

## 4. API design

- URLs are kebab-case, use plural nouns, and are written in English. The HTTP method is the verb and IDs go in the path. Non-CRUD actions use `POST /resources/{id}/{verb}`.
- Query parameters: filters by field name, `sort` and `order`, `search`, `cursor` and `limit` (or `page` and `limit` for small admin lists), `from` and `to` in ISO-8601 with a timezone.
- Status codes: 200, 201 (create), 204 (delete), 400 (validation), 401, 403, 404, 409 (conflict or duplicate), 413, 415, 422, 429, 500, 502, 503.
- **Error shape** is stable and documented. The default is `{ "error": { "code": "XX-4001", "message": "…", "details": [{ "field": "…", "message": "…" }] } }`, with a project prefix instead of `XX`. A project MAY use a simpler shape, but it MUST be the same shape across all endpoints.
- Versioning: bump the major version only for breaking changes. Keep the old version for at least 6 months, and announce retirement with the `Deprecation: true` and `Sunset: <date>` headers.
- Rate limits respond with `429` and send `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset`. Defaults:
  - login: 5 per 15 minutes per IP and per account, with backoff;
  - other auth endpoints: 10 per minute per IP;
  - writes: 10 per minute per IP;
  - public reads: 60 per minute per IP;
  - authenticated requests: 60 per minute per user.
- API keys: one opaque key per client, stored hashed (SHA-256 or better), sent as `X-Api-Key`, revocable, with `last_used_at` recorded.
- Idempotency: any endpoint that creates money movement or irreversible side effects accepts `Idempotency-Key` (UUID v4, 24-hour TTL).
- Every endpoint is documented in OpenAPI with examples and error codes.

## 5. Security

- **Secrets** live in environment variables or a secret manager. Each secret has an owner. Secrets are never sent over chat. Rotation: database passwords every 3 months, signing keys every 6 months, encryption keys every 12 months, and immediately after any exposure.
- **Authentication:**
  - Sessions use httpOnly, Secure, SameSite cookies, and tokens are never stored in `localStorage`.
  - Logging out invalidates the session; changing a password invalidates all sessions.
  - Prefetch and other speculative requests (`Next-Router-Prefetch`, `Purpose: prefetch`) never refresh, reset, or clear the session or its cookies.
  - Public sign-up is closed unless the product needs it.
- **Authorization:**
  - Permissions are granular (`{resource}:{action}`), with no god role.
  - Check ownership on every by-ID endpoint, using the identity from the session and never the identity in the request. This prevents BOLA/IDOR.
  - Input DTOs are whitelists to prevent mass assignment.
- **Input and output:**
  - Use parameterized queries only.
  - Sanitize user HTML on write with an allowlist sanitizer before it is ever rendered.
  - Escape JSON-LD and any data embedded in `<script>`.
- **Masking identifiers** (national IDs, account and phone numbers, emails): reveal at most a quarter of the value at each end, and never more than 4 characters per end (16 digits: at most `3201********0001`; 8 characters: at most `12****78`). All masking goes through one shared helper per codebase; no ad-hoc slicing.
- **Uploads:**
  - Detect the type from magic bytes, never from the client's MIME type or filename.
  - Enforce the size limit in the app.
  - Store under a random UUID name with an extension derived from the detected type.
  - Keep buckets private and serve files through the app or short-lived signed URLs.
- **Headers:**
  - `Content-Security-Policy` (`default-src 'self'` and up);
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains`;
  - `X-Content-Type-Options: nosniff`;
  - `X-Frame-Options: DENY` (or CSP `frame-ancestors 'none'`);
  - `Referrer-Policy: strict-origin-when-cross-origin`;
  - a `Permissions-Policy`;
  - CORS with an allowlist, never `*` on credentialed routes;
  - `Cache-Control: no-transform` on HTML served behind Cloudflare or another CDN, so features such as email obfuscation do not rewrite the markup.
- **Dependencies:**
  - Run a dependency audit in CI that fails on high or critical findings. Enable Dependabot or Renovate.
  - Apply minor and patch updates every 2 weeks. Apply majors after evaluating them.
  - Run gitleaks in CI.
  - On public repositories, enable CodeQL and secret scanning; both are free there.
- **Remediation SLA:** critical within 24 hours, high within 3 working days, medium within 2 weeks, low in the next cycle. Prefer upgrading the vulnerable package. Use an override only for transitive dependencies, and record it in the changelog.
- **Incidents:** P1 response in 15 minutes, P2 in 1 hour, P3 in 4 hours, P4 in 24 hours. For a breach: isolate (T+15m), notify internally (T+30m), assess (T+1h), contain (T+4h), notify affected users (T+24h), post-mortem (T+30d).
- **Verification:** run a vulnerability assessment every major release or every 6 months, and a penetration test yearly. Until a scan has actually run, the status is "unknown", not "secure".

## 6. Database (PostgreSQL)

The full rules, examples, monitoring queries, and the go-to-production checklist are in [stacks/postgres.md](stacks/postgres.md). The summary:

- **Table names depend on the owner. Ask first** whether the work is a PT APi project, unless the path or repository makes it obvious:
  - **PT APi company projects** (everything under `~/Project/APi/`): a prefix is MANDATORY, then plural snake_case. `tr_` reference/master data, `tt_` transactional data, `tj_` many-to-many junctions, `th_` immutable history, logs, and snapshots. No other prefix without an ADR.
  - **Personal projects:** prefixes are FORBIDDEN; plain plural snake_case.
- **Naming:** snake_case English identifiers and data values. Column suffixes `{entity}_id`, `is_`/`has_`/`can_`, `_at` (TIMESTAMPTZ), `_date`. Objects `idx_`, `uix_`, `uq_`, `fk_{table}_{column}`, `chk_`, `trg_`, `fn_`.
- **Types:** `BOOLEAN`, `TIMESTAMPTZ`, `JSONB`, `INET`, `NUMERIC(18,2)` for money. Statuses are `TEXT` + `CHECK` or a lookup table, never a new Postgres ENUM (ENUM values cannot be removed or renamed in place, and adding one cannot share a transaction with its use).
- **Standard columns:** `id`, `created_at`, `updated_at` (trigger) everywhere; business tables add `deleted_at`, `created_by`, `updated_by`; `is_active` only for an independent toggle.
- **Keys:** UUIDs for entities, never sequential IDs in public URLs. Every foreign key has an explicit `ON DELETE` and an index. No circular foreign keys.
- **Integrity:** `NOT NULL`, `CHECK`, and partial `UNIQUE` in the database, not only in the app.
- **Audit:** an append-only `audit_logs` table, plus trigger-fed row history where compliance needs it. History tables are immutable by trigger and by grants.
- **Access and data protection:** least-privilege app role, TLS, forced RLS on tenant tables (exceptions in an ADR). Sensitive PII is encrypted in the app with a keyed hash for lookups. No credentials in tables.
- **Performance:**
  - `EXPLAIN ANALYZE` every new query on a realistic dataset. Database targets: PK lookup < 5 ms, paginated list < 50 ms; a list endpoint end to end < 500 ms.
  - No N+1, including per tab and per list item. Load each aggregate once per request.
  - Compare and aggregate in SQL (`snapshot = $1::jsonb`), not by re-encoding large JSON in the app.
  - Keyset pagination and partial indexes on large tables.
- **Migrations:** timestamped, one change each, in a transaction, never edited after being applied, expand → backfill → constrain → contract, `CREATE INDEX CONCURRENTLY`, run by the pipeline before the release.
- **Backups:** daily `pg_dump -Fc` verified with `pg_restore -l`, 7 days kept, skipped with an alert when the disk is above 90%. With RLS, dump with a role that sees every tenant (or `--enable-row-security` plus the tenant setting), or the dump is silently incomplete. Production adds PITR with 30 days and a monthly restore test (RTO < 4 h, RPO < 1 h).

## 7. Frontend, performance, SEO, accessibility

- Render on the server by default. Use static generation or ISR for public pages. Load JavaScript only for interactive islands, and lazy-load rarely used components.
- Shape API responses so the client receives only the fields it renders.
- Images use the framework's image component (AVIF/WebP, `sizes`, `priority` only above the fold). Self-host fonts with `font-display: swap`.
- Third-party scripts (analytics, pixels, chat) load after interaction or when idle, never in the critical path.
- **Performance is a gate, not a goal.**
  - Budget: LCP < 2.5 s, INP < 200 ms, CLS < 0.1 at p75; Lighthouse accessibility, best practices, and SEO = 100; performance ≥ 90 (target 100) on mobile and desktop.
  - Keep the budget in `lighthouserc.json`, and enforce it with Lighthouse CI on every production deploy and on a daily schedule. Content edited through a CMS or AI agent changes pages without a deploy, so a push-only check misses those regressions.
- **Public pages are static or ISR.**
  - Never read cookies, headers, or the session in a public render path. Use the framework's draft or preview mode for previews.
  - Revalidate on every content write.
  - A public HTML response with `Cache-Control: no-store` is a bug.
- **AI-generated pages stay inside the budget by construction.**
  - Agents compose validated blocks; they never write raw HTML, CSS, or JS.
  - Blocks render on the server with no client JS above the fold.
  - Heavy media (video, Lottie, embeds) loads lazily after the largest contentful paint, with a static poster.
  - Before adding a new block or effect, measure it with Lighthouse on a page that uses it.
- A CDN never caches personalized or session pages. Cache keys for authorized data include the user.
- Responsive behavior comes from CSS, not from device-sniffing React branches.
- **Async state:** only the latest request may write state. Tag each load with a request id or abort the previous one, so a slower, superseded response never overwrites newer data. After a mutation, invalidate or refetch the query key that is active now, not one captured before the user changed filters or tabs.
- **URL state:** every menu and tab has its own URL. An unknown tab value falls back to the first valid tab. A deep link to a missing record shows a not-found state, never the list.
- **Never lose user input:**
  - A dialog or form with entered data asks before discarding it.
  - When `window.open` is blocked, show a message with a link; never navigate the current tab away from a filled form.
- **Accessibility:**
  - Every interactive element is reachable and operable by keyboard. Use real `<button>` and `<a>` elements; when a non-native element is unavoidable, give it `role`, `tabIndex`, and Enter/Space handlers as literal JSX attributes.
  - Form fields have labels and images have alt text.
  - Dialogs use `<dialog>` or an accessible primitive, close on Escape, and return focus.
  - Animations respect `prefers-reduced-motion`.
- **SEO and answer engines** (for public content):
  - canonical URLs, titles of at most 60 characters, and descriptions of at most 160;
  - Open Graph tags, a sitemap with last-modified dates, `robots.txt`, and JSON-LD;
  - `llms.txt` plus a clean Markdown copy of each article.

## 8. Testing and the quality bar

A change is **done** only when all of these hold:

1. Lint passes with **0 warnings**, the formatter's check passes, and the typecheck passes. Run them on the whole repository, not per package.
2. Unit tests pass. Every non-trivial parser, validator, or security path has at least one test that fails if the logic breaks. The coverage target is ≥ 70% for domain and service code.
3. Integration or e2e checks for the API and critical flows pass against a running instance.
4. The dependency audit shows no high or critical findings, and the secret scan is clean.
5. No source file exceeds 800 lines unless that is justified.
6. Behavior was observed in the real app (a browser or a real API call), not only inferred from types.
7. Docs, `.env.example`, `CHANGELOG.md`, and any affected ADR are updated.

**Measure, don't claim.** Keep a `docs/quality.md` table with the date, target, status, and the command that proves each line. "Not run yet" is a valid status; "passing" without a command is not.

**No false alarms.** A CI step may fail the build only if it can explain the failure in terms of the commit's changes.

- Network downloads retry (`curl --retry 5 --retry-delay 5 --connect-timeout 20`).
- A missing optional tool skips its step with a warning.
- Readiness checks poll inside a retry loop.

**Flaky tests are bugs.** Fix a flaky test at its root cause in the same work session. Re-run a red CI job at most once; a second red is a real failure. Tests never free a shared resource (port, file, database, temp directory) that parallel tests or processes could grab and reuse; simulate an outage by making the resource fail in place instead.

## 9. CI/CD and release

- **CI on every push and PR:**
  - install with a frozen lockfile;
  - lint, format check, typecheck, tests;
  - secret scan and dependency audit;
  - a build check.
- **CD proves the rollout:**
  - Embed the commit SHA in the build and report it from the health endpoint.
  - A deploy counts as successful only when production reports the new SHA. A green pipeline alone does not count.
- Use preview environments for every PR when the platform offers them.
- **Solo flow without PRs:** push to a `ci/**` branch first. When it is green, fast-forward `main` to it after checking that `main` is an ancestor (`git merge-base --is-ancestor main ci/x`); never force-push `main`; this verified fast-forward is the only direct push to `main`. Mirror to a second remote only after `main` is green there.
- Avoid peak-hour releases.
- **Rollback:**
  - Keep a plan that completes in under 2 minutes: the platform's instant rollback or the previous image tag.
  - Roll back within 30 minutes when the error rate rises above 5%, P95 latency exceeds twice the baseline, or users report broken core flows.
  - Pair database rollbacks with a forward fix or a down migration.
- Do not build on laptops when CI builds the app; verify locally with lint, typecheck, and tests.

## 10. Observability

- Each service has a dashboard for request rate, error rate, and P50/P95/P99 latency.
- **Alerts:**
  - error rate: warn above 1% over 5 minutes, critical above 5% over 2 minutes;
  - P99 latency: warn above 500 ms, critical above 2,000 ms;
  - database connections: warn above 80%, critical above 95%.
- Run an uptime monitor on public endpoints.
- Scheduled jobs have a dead-man's switch. A partial failure never exits with code 0.
- An alert is not done until its receiver (Telegram, email, pager) is configured and a test alert has arrived.
- **Logs survive redeploys:** ship container logs to a central store (for example Loki through Grafana Alloy). Cap local `json-file` logs with `max-size` and `max-file` so they cannot fill the disk.

## 11. Documentation

- `README.md`: what the project is, quick start, environment variables, scripts, deploy, and architecture overview. Keep it current in the same PR as the change.
- `AGENTS.md`: the rules for agents (from `templates/AGENTS.md`). `CLAUDE.md` imports it.
- `docs/adr/NNNN-title.md`: Context, Decision, and Consequences, written for every decision someone would otherwise have to ask the author about.
- `docs/quality.md`: the measured quality bar (§8).
- `CHANGELOG.md`, `SECURITY.md` (how to report a vulnerability), and `.env.example`.
- Review this standard every 6 months or after a major architecture change.

---

# Stack: TypeScript + Next.js

Applies on top of [STANDARD.md](../STANDARD.md). The reference implementation is NextPress.

## Tooling

| Concern         | Choice                                                                                                                                                          |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Package manager | pnpm (pinned with `packageManager`), frozen lockfile in CI                                                                                                      |
| Language        | TypeScript `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`                                                                                   |
| Lint            | ESLint 9 flat config: `next/core-web-vitals` + `next/typescript` (Next 16: import `eslint-config-next/core-web-vitals` directly; Next 15: through `FlatCompat`) |
| Format          | Prettier: `semi: false`, `singleQuote: true`, `printWidth: 100`, `trailingComma: "es5"`, `prettier-plugin-tailwindcss`                                          |
| Test            | Vitest (`src/**/*.test.ts`), Playwright for e2e when the project needs browser flows                                                                            |
| UI              | Tailwind CSS v4 + shadcn/ui, `next/link` for internal links, `next/image` for images                                                                            |
| Validation      | zod 4 on every server boundary (route handlers, server actions, env)                                                                                            |

Copy the configs from `templates/nextjs/`.

## Scripts (same names in every project)

```json
"dev": "next dev --turbopack",
"build": "next build",
"start": "next start",
"lint": "eslint . --max-warnings 0",
"format": "prettier --write .",
"format:check": "prettier --check .",
"typecheck": "tsc --noEmit",
"test": "vitest run"
```

Local definition of done: `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test`. Do not run `next build` on a laptop; CI builds.

## Structure

- Single app: `src/app` (routes), `src/components` (with `ui/` for shadcn), `src/lib` (server utilities, env, auth), `src/server` (repositories, API, integrations), `src/core` (schema, validators, types). Split into packages only when something is published or deployed separately (record an ADR).
- File names kebab-case; components PascalCase; hooks `use*`; constants SCREAMING_SNAKE; server actions end in `Action` and return `{ ok: true, data } | { ok: false, message }`.
- Server-only modules import `server-only`. Route handlers (`app/api`) only for what server actions cannot do: public API, webhooks, files, MCP.
- No global client state store until a real need appears.

## Rules that bite

- `src/lib/env.ts` parses `process.env` with zod once; every other module imports `env`. No `process.env.X ?? 'fallback'` elsewhere.
- `NEXT_PUBLIC_*` is inlined at build time. Changing it needs a rebuild; it cannot vary per tenant.
- `dangerouslySetInnerHTML` only for HTML sanitized on write (sanitize-html/DOMPurify allowlist) or escaped JSON-LD.
- `console.error` only at the top-level error boundary or API `onError`; everything else goes through the logger.
- Prefetches (`<Link>` and `router.prefetch`) hit middleware and route handlers too. Session refresh or sign-out logic in middleware skips requests with `Next-Router-Prefetch` or `Purpose: prefetch`.
- Dev server caches (Turbopack) can serve stale modules after provider/layout changes: restart with a clean `.next` before concluding code is wrong.
- zod 4: `.default()` survives `.partial()`. Derive update schemas from a base without defaults (see STANDARD §3).

## Code fundamentals (enforced by lint as errors)

- **Rules of Hooks:** hooks run at the top level of a component or custom hook, never inside `if`, loops, callbacks, or after an early `return`. `react-hooks/rules-of-hooks` and `react-hooks/exhaustive-deps` are errors.
- **React Compiler rules are errors:** `react-hooks/set-state-in-effect`, `refs`, `purity`, `immutability`, `preserve-manual-memoization`, `static-components`.
  - Derive values during render instead of copying props into state with an effect. Reset state with a `key`, not an effect.
  - Never call `setState` while rendering, not even behind an `if`.
  - Effects synchronize with external systems (subscriptions, timers, the DOM, fetches). Data loading uses a server component, a server action, or a data hook (`useSWR`/TanStack Query); a hand-written fetch in an effect sets state only in its async callback, aborts or ignores superseded requests (an `AbortController` or a request id compared before `setState`), and never lets an older response overwrite newer state (STANDARD §7).
  - After a mutation, invalidate the query key that is active now (`queryClient.invalidateQueries({ queryKey: currentKey })` or `mutate(currentKey)`), not a key captured in a closure before filters or tabs changed.
  - Do not read or write `ref.current` during render. Keep render pure: no `Date.now()`, `Math.random()`, or mutation of props or module state.
- **Types:** no `any` (use `unknown` and narrow, generics, or the library's own types), no `@ts-ignore` (use `@ts-expect-error` with a reason, temporarily), no non-null `!` on values that can be absent. `@typescript-eslint/no-explicit-any` and `no-unused-vars` (with `^_` ignore pattern and `ignoreRestSiblings`) are errors.
- **No dead code:** unused imports, variables, props, and exports are deleted, not prefixed.
- **Images and navigation:** use `next/image` and `next/link`/`router.push`; `<img>` only for blob/data URLs or user content where the optimizer cannot help, with the reason in an ADR.
- **Accessibility:** clickable elements are `<button>`/`<a>`; a backdrop that closes on click has `aria-hidden` and the dialog also closes on Escape.

---

# Stack: PostgreSQL

Applies on top of [STANDARD.md](../STANDARD.md) §6, which keeps the summary. PostgreSQL 15+.

Source: translated, restructured, and merged from `~/Project/APi/docs/old/db_gtp_standards.md` ("Database Standards — Go-to-Production", Indonesian). That file stays as the original; this one wins where they differ.

## 0. Before designing tables: PT APi project or not?

Table prefixes depend on who owns the project. Agents MUST ask "Is this a PT APi project?" before designing tables, unless the answer is obvious:

- **Obvious PT APi:** the repository lives under `~/Project/APi/`, its remote is the company GitLab, or its schema already uses the prefixes below.
- **Obvious personal:** Dani's own products (for example NextPress, pebisnice, landingpage) or a repository on his personal GitHub outside `~/Project/APi/`.

When an existing schema contradicts the rule, follow the existing schema and raise it; never mix both styles in one database.

## 1. Naming

### Tables

| Project                | Rule                                                | Example                                                   |
| ---------------------- | --------------------------------------------------- | --------------------------------------------------------- |
| PT APi company project | **MUST** use a prefix: prefix + plural snake_case   | `tt_orders`, `tr_users`, `tj_user_roles`, `th_audit_logs` |
| Personal project       | Prefixes are **forbidden**: plain plural snake_case | `orders`, `users`, `user_roles`, `audit_logs`             |

PT APi prefixes (the complete set in use across current company schemas):

| Prefix | Meaning                           | Contains                                                                                                                         | Examples                                                    |
| ------ | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `tr_`  | Reference / master data           | Slow-changing data other rows point to: users, tenants, roles, menus, settings, plans, products, prices, templates, lookup codes | `tr_users`, `tr_settings`, `tr_references`, `tr_deed_types` |
| `tt_`  | Transactional / dynamic data      | Rows created by day-to-day work: orders, payments, files, sessions, notifications, profiles, tokens                              | `tt_orders`, `tt_payments`, `tt_files`                      |
| `tj_`  | Junction (many-to-many)           | Only the two foreign keys plus link metadata                                                                                     | `tj_user_roles`, `tj_role_permissions`                      |
| `th_`  | History, log, or version snapshot | Append-only, immutable (UPDATE and DELETE blocked by trigger)                                                                    | `th_audit_logs`, `th_status_histories`, `th_form_versions`  |

- No other prefix exists. Adding one (for example `ts_`, `tm_`, `tl_`) needs an ADR first.
- Junction names: singular first entity + plural second (`tj_user_roles`).
- Lookup tables are `tr_` in PT APi projects (`tr_status_types`) and unprefixed in personal ones (`status_types`).
- The prefix is part of the table name everywhere it appears: index, constraint, trigger, and policy names.

### General

- Identifiers are snake_case, lowercase, English. Tables plural, columns singular. Only industry abbreviations (`id`, `url`, `ip_address`); never `nm`, `amt`, `usr_id`.
- Data values (codes, statuses, setting keys) are English too; only labels shown to users may be in the product's language.

### Columns

| Kind                    | Convention                       | Example                               |
| ----------------------- | -------------------------------- | ------------------------------------- |
| Primary key             | `id`                             | `id`                                  |
| Foreign key             | `{entity}_id`                    | `user_id`, `company_id`               |
| Boolean                 | `is_`, `has_`, `can_`            | `is_active`, `has_paid`               |
| Timestamp (TIMESTAMPTZ) | `_at`                            | `paid_at`, `expired_at`               |
| Date only (DATE)        | `_date`                          | `birth_date`                          |
| Money and counts        | `amount`, `total_`, `_count`     | `total_amount`, `retry_count`         |
| Status                  | `status` or `{x}_status`         | `payment_status`                      |
| JSON                    | `_data`, `_metadata`, `_payload` | `extra_data`                          |
| URL / storage path      | `_url`, `_path`, `_key`          | `avatar_url`, `storage_key`           |
| External reference      | `_ref`, `_ref_no`, `_code`       | `internal_ref_no`                     |
| Encrypted / hashed      | `_enc`, `_hash`                  | `national_id_enc`, `national_id_hash` |

### Indexes, constraints, triggers, functions

| Object            | Pattern                  | Example (personal / PT APi)                        |
| ----------------- | ------------------------ | -------------------------------------------------- |
| Index             | `idx_{table}_{columns}`  | `idx_payments_status` / `idx_tt_payments_status`   |
| Unique index      | `uix_{table}_{columns}`  | `uix_users_email`                                  |
| Unique constraint | `uq_{table}_{columns}`   | `uq_contacts_user_id_type_value`                   |
| Foreign key       | `fk_{table}_{column}`    | `fk_payments_subscription_id`                      |
| Check             | `chk_{table}_{rule}`     | `chk_payments_amount_positive`                     |
| Trigger           | `trg_{table}_{purpose}`  | `trg_users_updated_at`, `trg_audit_logs_immutable` |
| Function          | `fn_{verb}_{object}`     | `fn_set_updated_at`, `fn_prevent_mutation`         |
| RLS policy        | `policy_{table}_{scope}` | `policy_orders_tenant`                             |

Foreign keys are named after the column, not the parent table, so `created_by` and `updated_by` on the same table do not collide.

## 2. Types

| Need                     | Type                                               | Note                                                |
| ------------------------ | -------------------------------------------------- | --------------------------------------------------- |
| Public or distributed ID | `UUID DEFAULT gen_random_uuid()`                   | Anything that appears in a URL or crosses services  |
| Internal high-volume ID  | `BIGSERIAL`                                        | Logs, history                                       |
| Small lookup ID          | `SERIAL` or a text `code` primary key              |                                                     |
| Short structured text    | `VARCHAR(n)`                                       | Set a real maximum                                  |
| Free text                | `TEXT`                                             |                                                     |
| Money                    | `NUMERIC(18,2)` with `CHECK (amount >= 0)`         | Never FLOAT, DOUBLE, or REAL                        |
| Rates                    | `NUMERIC(p,s)`, e.g. `NUMERIC(10,6)`               |                                                     |
| Currency                 | `CHAR(3)`                                          | ISO 4217                                            |
| Boolean                  | `BOOLEAN`                                          | Never INTEGER 0/1                                   |
| Point in time            | `TIMESTAMPTZ`                                      | Never `TIMESTAMP` without a time zone               |
| Calendar date            | `DATE`                                             |                                                     |
| IP address               | `INET`                                             |                                                     |
| Structured metadata      | `JSONB`                                            | Indexable; never for data you filter on every query |
| Status                   | `TEXT` / `VARCHAR(n)` + `CHECK`, or a lookup table | See §6                                              |
| Encrypted value          | `BYTEA` or base64 `TEXT`                           | Ciphertext only, never plaintext                    |

## 3. Standard columns

```sql
id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
deleted_at  TIMESTAMPTZ,
created_by  UUID        REFERENCES users(id) ON DELETE SET NULL,
updated_by  UUID        REFERENCES users(id) ON DELETE SET NULL
```

- Every table: `id`, `created_at`, `updated_at`. Business tables add `deleted_at`, `created_by`, `updated_by` (foreign keys of the same type as `users.id`, never a name string).
- `is_active` only when an on/off toggle is independent of deletion.
- Approval flows add `approved_at`/`approved_by`, `rejected_at`/`rejected_by`, `rejection_reason`.
- History tables (`th_` or append-only logs) have `created_at` only: no `updated_at`, no `deleted_at`.
- `updated_at` is maintained by one shared trigger:

```sql
CREATE OR REPLACE FUNCTION fn_set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
```

## 4. Keys and relations

- Never expose a sequential ID publicly. A `BIGSERIAL` table that needs a public reference gets a separate `code` or slug (`ORD-00000001`).
- Every foreign key states `ON DELETE` explicitly: `CASCADE` for owned children, `SET NULL` for optional links, `RESTRICT` for critical data.
- Every foreign key column is indexed.
- No circular foreign keys. Model "the current price" as `prices.product_id` plus a validity filter, not `products.price_id`.
- Never store a `{entity}_code` next to `{entity}_id` as a second reference; resolve the code through a join. Exception: a code that must survive the referenced row being replaced (record it in an ADR).

## 5. Indexes

```sql
CREATE INDEX idx_payments_subscription_id ON payments (subscription_id);
CREATE INDEX idx_payments_status ON payments (status) WHERE deleted_at IS NULL;
CREATE INDEX idx_payments_subscription_id_status ON payments (subscription_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_audit_logs_created_at ON audit_logs (created_at DESC);
CREATE UNIQUE INDEX uix_users_email ON users (email) WHERE deleted_at IS NULL;
```

- Index foreign keys, frequent filters, range-queried timestamps, and column pairs that are always filtered together (composite, most selective first).
- Use partial indexes `WHERE deleted_at IS NULL` on soft-deleted tables, and partial unique indexes so a deleted row does not block re-creation.
- Do not index booleans, tables under 1,000 rows, or rarely queried columns. Every index slows writes.
- Build indexes on live tables with `CREATE INDEX CONCURRENTLY` (outside a transaction).
- Review unused indexes monthly and drop them after confirming they back no constraint:

```sql
SELECT schemaname, relname AS table_name, indexrelname AS index_name, idx_scan
FROM pg_stat_user_indexes
WHERE idx_scan = 0 AND indexrelname NOT LIKE '%_pkey'
ORDER BY relname;
```

## 6. Constraints and statuses

- Enforce rules in the database, not only in the app: `NOT NULL` for required columns, `CHECK` for ranges (`amount >= 0`, `port BETWEEN 1 AND 65535`, `valid_until IS NULL OR valid_until > valid_from`), `UNIQUE` for natural keys (`internal_ref_no`, `idempotency_key`).
- **Statuses use `TEXT` (or `VARCHAR(n)`) with a `CHECK` constraint, or a lookup table. Do not create Postgres ENUM types.** Why:
  - removing or renaming an ENUM value needs a type rebuild, and `ALTER TYPE … ADD VALUE` cannot be used in the same transaction that adds it, which breaks one-transaction migrations;
  - a `CHECK` is changed with a plain drop-and-add in one transaction, and legacy data can be loaded with the check dropped and restored afterwards;
  - the storage saving of an ENUM is irrelevant at these volumes.
- Use a lookup table instead of a `CHECK` when admins add values without a deploy, when values carry metadata (label, description, color, sort order), or when several tables share the set.
- Existing ENUM types may stay until a migration touches them; do not add new ones.
- Keep shared code values in one case (uppercase codes such as `ACTIVE`, `APPROVED`) across every service that reads them.

```sql
status TEXT NOT NULL DEFAULT 'UNPAID'
  CONSTRAINT chk_payments_status CHECK (status IN ('UNPAID', 'PAID', 'EXPIRED', 'FAILED', 'REFUNDED'))

CREATE TABLE status_types (
  code        VARCHAR(50)  PRIMARY KEY,
  label       VARCHAR(100) NOT NULL,
  description TEXT,
  sort_order  INTEGER      NOT NULL DEFAULT 0
);
```

## 7. Soft delete

- Business tables soft-delete with `deleted_at`; every read filters `deleted_at IS NULL`. Restore sets it back to `NULL`. Both set `updated_by`.
- Not soft-deleted: immutable history and audit tables, lookup tables, and data that may legally be removed for good.

## 8. Audit trail

Two levels:

1. **Application audit log** (who did what), always:

```sql
CREATE TABLE audit_logs (
  id          BIGSERIAL    PRIMARY KEY,
  actor_id    UUID         REFERENCES users(id) ON DELETE SET NULL,
  action      VARCHAR(100) NOT NULL,
  entity_type VARCHAR(100),
  entity_id   TEXT,
  description TEXT,
  ip_address  INET,
  user_agent  TEXT,
  old_value   JSONB,
  new_value   JSONB,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
```

`action` is `{entity}.{verb}` (`user.login`, `payment.approve`). Never store secrets or full PII in `old_value`/`new_value`.

2. **Row history** (strict compliance only): a `{table}_history` table (`th_` in PT APi projects) filled by trigger with the old row, `operation` (`I`/`U`/`D`), and `changed_at`, or the `pgaudit` extension for query-level logging.

Audit, history, and callback tables are immutable:

```sql
CREATE OR REPLACE FUNCTION fn_prevent_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'table % is immutable', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_logs_immutable BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION fn_prevent_mutation();
```

Also revoke `UPDATE, DELETE` on them from the app role. A correction is a new row, never an edit.

## 9. Security

- **No credentials in tables.** Database, FTP, and API secrets live in the secret manager or runtime environment, never in a settings row.
- **Passwords:** argon2id (new systems) or bcrypt with cost ≥ 12, stored as `password_hash`. Never plaintext, MD5, SHA-1, or a reversible encryption.
- **Sensitive data encryption** (national ID numbers, bank accounts, card numbers, tokens):
  - Encrypt in the application with AES-256-GCM and keys from a KMS or secret manager, store ciphertext in `{column}_enc`. Prefer this over `pgcrypto`, which puts the key in SQL text and query logs.
  - For lookups and uniqueness, add `{column}_hash` = keyed HMAC-SHA-256 of the normalized value, and index that. Never index or search plaintext.
  - Keep the data key separate from other keys (session, signing). Key rotation re-encrypts in a background job.
  - Display only masked values (see STANDARD §5).
- **Least privilege:** the app never connects as a superuser or the table owner. Separate roles for migrations (owner), the app (read/write, no DDL), and read-only reporting.

```sql
CREATE ROLE app_writer;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_writer;
REVOKE UPDATE, DELETE ON audit_logs FROM app_writer;
```

- **Row level security** for multi-tenant tables:

```sql
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders FORCE ROW LEVEL SECURITY;
CREATE POLICY policy_orders_tenant ON orders
  USING (tenant_id = current_setting('app.current_tenant_id')::bigint);
```

- Set the tenant per transaction (`SET LOCAL app.current_tenant_id = …`), never per pooled connection.
- `FORCE` so the owner role is filtered too. Tables that carry `tenant_id` without RLS are listed in an ADR.
- Duplicate or missing rows across tenants: suspect RLS and the tenant setting first.
- Connections use TLS (`sslmode=require` or stricter).

## 10. Performance

- **Pooling:** apps connect to a pooler (PgBouncer in transaction mode, or the platform's pooler), not directly. Keep `max_connections` at 100–200. Serverless apps always use a transaction-mode pooler.
- **Targets** (database time): primary-key lookup < 5 ms, paginated list < 50 ms, joins of three or more tables < 200 ms, aggregates and reports < 500 ms, background job queries < 5 s. End to end, a list endpoint stays under 500 ms on a realistic dataset.
- **Prove it:** run `EXPLAIN (ANALYZE, BUFFERS)` on every new query, on a dataset with production-like volume. Warning signs: `Seq Scan` on a large table (missing index), nested loops over large row counts, large estimate errors (run `ANALYZE`).
- **No N+1.** Fetch children for a page of parents in one query (`= ANY($1)` or a join), including per tab and per list item in the UI. Load each aggregate once per request and pass it down.
- **Compute in SQL, not the app.** Compare, filter, and aggregate where the data lives, for example `WHERE snapshot = $1::jsonb` instead of loading and re-encoding large JSON to compare it.
- **Pagination:** keyset on large tables, with a stable tiebreaker:

```sql
SELECT * FROM payments
WHERE (created_at, id) < ($1, $2)
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

- **Partitioning:** tables expected to pass 10 million rows (audit logs, callbacks) are range-partitioned by month from the start.
- **Autovacuum:** keep it on; for high-churn tables tune it per table:

```sql
ALTER TABLE payments SET (autovacuum_vacuum_scale_factor = 0.01, autovacuum_analyze_scale_factor = 0.005);
```

## 11. Migrations

- File name `YYYYMMDDHHMMSS_{action}_{object}.up.sql` and `.down.sql` (for example `20261126100000_create_orders.up.sql`). A timestamp avoids number clashes between branches.
- One change per file, inside a transaction, idempotent or with a working down migration. `CREATE INDEX CONCURRENTLY` goes in its own file without a transaction.
- Never edit an applied migration; add a new one. Seeds that already ran are fixed by a new seed that updates.
- Test on staging with production-like data before production.
- Zero-downtime order:
  1. **Expand:** add nullable columns, new tables, concurrent indexes, new foreign keys, widened types.
  2. **Backfill** in a background job and verify.
  3. **Constrain:** `NOT NULL`, `UNIQUE`, `CHECK` once the data is clean (`NOT VALID` then `VALIDATE CONSTRAINT` on large tables).
  4. **Contract:** drop old columns and tables only after a deprecation phase.
- Migrations run from the pipeline before the new app version; a failed migration stops the release.

## 12. Backups and restore

- Daily `pg_dump -Fc`, verified right after by `pg_restore -l` (a dump that cannot be listed is a failed backup). Keep 7 daily dumps locally; copy them off the host.
- Skip the backup and alert when the disk is above 90% full, rather than filling the disk and taking the database down.
- **RLS makes dumps silently incomplete.** Dump with a role that bypasses RLS (owner or `BYPASSRLS`), or, when the backup role is subject to RLS, use `pg_dump --enable-row-security` with the tenant setting that makes the policies return every row (for example `PGOPTIONS='-c app.current_tenant_id=…'`). Compare row counts of the restored copy with the source.
- Production adds WAL archiving for point-in-time recovery, 30-day retention, and a restore tested monthly. Targets: RTO < 4 hours, RPO < 1 hour.
- A backup job has a dead-man's switch and alerts on failure.

## 13. Monitoring

Enable `pg_stat_statements`. Check these regularly and alert on: slow queries over target, dead tuples above 20%, disk above 80%, connections above 80%.

```sql
SELECT query, calls, mean_exec_time, total_exec_time
FROM pg_stat_statements ORDER BY mean_exec_time DESC LIMIT 20;

SELECT relname, n_dead_tup, n_live_tup,
       round(n_dead_tup * 100.0 / nullif(n_live_tup + n_dead_tup, 0), 2) AS dead_pct,
       last_autovacuum, last_autoanalyze
FROM pg_stat_user_tables ORDER BY n_dead_tup DESC;

SELECT pid, wait_event_type, wait_event, state, query
FROM pg_stat_activity WHERE wait_event IS NOT NULL AND state <> 'idle';
```

## 14. Schema audit

Keep a schema audit script in the repository (for example `db/schema_check.sql`) that prints offending rows and expects none. Run it in CI against a migrated database.

```sql
SELECT c.conrelid::regclass AS table_name, a.attname AS column_name
FROM pg_constraint c
JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
WHERE c.contype = 'f'
  AND NOT EXISTS (SELECT 1 FROM pg_index i WHERE i.indrelid = c.conrelid AND i.indkey[0] = c.conkey[1]);

SELECT conrelid::regclass, conname FROM pg_constraint WHERE contype = 'f' AND confdeltype = 'a';

SELECT table_name, column_name FROM information_schema.columns
WHERE table_schema = 'public' AND data_type IN ('timestamp without time zone', 'real', 'double precision');

SELECT relname FROM pg_class WHERE relrowsecurity AND NOT relforcerowsecurity;

SELECT tablename FROM pg_tables
WHERE schemaname = 'public' AND tablename <> 'schema_migrations' AND tablename !~ '^t[rtjh]_';
```

The last query applies to PT APi projects only; personal projects check the opposite (`tablename ~ '^t[rtjh]_'`).

## 15. Go-to-production checklist

### Schema

- [ ] PT APi or personal decided; table names follow the matching prefix rule
- [ ] Identifiers snake_case, lowercase, English; tables plural; no ambiguous abbreviations
- [ ] No circular foreign keys; no redundant `_code` next to an `_id`
- [ ] Every foreign key has an explicit `ON DELETE` and an index
- [ ] `BOOLEAN` for flags, `TIMESTAMPTZ` for times, `NUMERIC(18,2)` for money
- [ ] Statuses are `TEXT` + `CHECK` or a lookup table; no new ENUM types

### Standard columns

- [ ] Every table has `id`, `created_at`, `updated_at` with `fn_set_updated_at`
- [ ] Business tables have `deleted_at`, `created_by`, `updated_by` (foreign keys to users)
- [ ] History and audit tables are immutable by trigger and by grants

### Security

- [ ] No credentials stored in tables
- [ ] Passwords hashed with argon2id or bcrypt (cost ≥ 12)
- [ ] Sensitive PII encrypted in the app (`_enc`) with an HMAC (`_hash`) for lookups
- [ ] App connects with a least-privilege role over TLS
- [ ] Multi-tenant tables use forced RLS, or the exception is in an ADR

### Performance

- [ ] Foreign keys indexed; partial indexes on soft-deleted tables; composite indexes for common filter pairs
- [ ] `EXPLAIN ANALYZE` run on every new query with realistic data; no N+1
- [ ] Keyset pagination on large tables
- [ ] Partitioning planned for tables expected above 10 million rows
- [ ] New indexes on live tables built `CONCURRENTLY`

### Migrations

- [ ] Timestamped names, one change per file, in a transaction, with a down migration
- [ ] Tested on staging with production-like data
- [ ] Zero-downtime order; no drop without a deprecation phase

### Operations

- [ ] `pg_stat_statements` on; autovacuum tuned for high-write tables
- [ ] Alerts for slow queries, dead tuples > 20%, disk > 80%, connections > 80%, with a tested receiver
- [ ] Daily verified backups that include every tenant's rows
- [ ] Last restore test within 30 days
- [ ] Schema audit script passes
