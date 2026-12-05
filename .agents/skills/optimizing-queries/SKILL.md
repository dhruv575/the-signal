---
name: optimizing-queries
description: Rules for every D1 (SQLite) read and write in the signal-api Worker (worker/): bounded reads, indexes and EXPLAIN QUERY PLAN, shared card shapes, batching, caching, and the Free plan's rows-read budget. Use when adding or changing SQL, a migration, an API route in worker/src, or the seed scripts; or when an endpoint is slow.
---

# Optimizing queries

D1 bills **rows read** (Free: 5M/day): every row SQLite touches, not rows returned. The site reads through Next's `'use cache'` (hourly) and the Worker's edge cache (`s-maxage=300`), so traffic rarely reaches D1; keep each query cheap anyway. Check a plan with `wrangler d1 execute DB --local --command "EXPLAIN QUERY PLAN …"`.

## Rules

- **Q1–Q3 Budget and plan.** List endpoints < 2k rows read, detail < 50. `SEARCH … USING INDEX` is good; `SCAN` of a big table or `TEMP B-TREE` over many rows is a finding.
- **Q4 Bounded.** Every list has a `LIMIT`.
- **Q6 Filter and sort on one index** (`person_list (published, kind, class_year DESC, name)`).
- **Q7 Only needed columns**; shared shapes are the `*_CARD` constants in `worker/src/db.ts`; all SQL lives in that file; no `SELECT *`.
- **Q9 No whole-table `COUNT(*)` on request paths.**
- **Q11 Keyset over OFFSET** if a list ever paginates.
- **Q14 Batch** independent statements with `db.batch`; the seed is one SQL file applied with `wrangler d1 execute --file`.
- **Q15 No N+1**: fetch sets with `IN`/`json_each` or a join, never a query per row.
- **Q19 Caches** have an owner, key, lifetime and invalidation: Next tags (`nextjs` N7), Worker `cache-control`, R2 images immutable by key.
- **Q22 Schema changes**: a new file in `worker/migrations/`, applied with `bun run db:migrate` (local) and `--remote`; update `src/lib/types.ts` and `scripts/content-to-sql.ts` in the same change.
- **Binding.** Values are always bound (`prepare(sql).bind(v)`), never interpolated.

## Checklist

- [ ] Q3 `EXPLAIN QUERY PLAN` shows index use, no big scans
- [ ] Q4 Every list bounded by `LIMIT`
- [ ] Q7 Only needed columns; SQL only in `worker/src/db.ts`
- [ ] Q9 No whole-table `COUNT(*)` on request paths
- [ ] Q11 Keyset pagination if paginating
- [ ] Q14 Independent statements batched
- [ ] Q15 No N+1 loops
- [ ] Q19 Cache owner, lifetime and invalidation written down
- [ ] Q22 Migration applied locally and remotely; types and seed updated

Lint rules (`app/…`) cite these ids; follow the fix the message gives.

References: `worker/src/db.ts`, `worker/migrations/`, `scripts/content-to-sql.ts`.
