# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [SemVer](https://semver.org/).

## [Unreleased]

### Added

- Next.js 16 app with the engineering standard v1.2.
- Postgres schemas `core`, `blog`, and `store` with the initial migration, `updated_at` triggers, and append-only audit and inventory tables.
- `GET /api/health` reporting the running commit.
- Database integrity tests.
- Security headers (HSTS, nosniff, frame denial, referrer and permissions policies).
- CI applies migrations to a Postgres service, runs the integration tests, and builds the app.
