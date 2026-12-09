# ADR-0001: Keep blog and store in one database with three Postgres schemas

- **Status:** accepted
- **Date:** 2026-12-09

## Context

sedarikini.my.id combines a content site (derived from NextPress) and a shop (derived from Pebisnice). Both need the same users, media, settings, and audit log, and blog posts link to products. Supabase exposes the `public` schema through its REST API to anyone holding the anon key.

## Decision

Use one Postgres database (a new Supabase project) with three schemas: `core` for auth, settings, media, and audit; `blog` for posts and taxonomies; `store` for catalog, stock, orders, payments, marketplace sync, and chat. Nothing is created in `public`. The app is single-tenant, so Pebisnice's `project_id` and RLS tenant helper are not carried over.

## Consequences

Cross-schema foreign keys (`blog.post_products` to `store.products`) keep content and catalog consistent. Tables are not reachable through Supabase's REST API unless a schema is exposed on purpose. A least-privilege app role and grants per schema are follow-up work before launch.
