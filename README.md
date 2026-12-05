# The Signal

Website for The Signal, a student collective at the University of Pennsylvania: the Anti-Resume, Confessions on Locust, Penn Through My Eyes, articles and the team.

- **Site:** Next.js 16 (App Router, Cache Components) on Vercel: https://www.thesign.al
- **Content:** Cloudflare D1, served read-only by the `signal-api` Worker: https://signal-api.dhruv575.workers.dev
- **Images:** Cloudflare R2, served by the same Worker at `/img/<key>`

## Develop

Requires [Bun](https://bun.sh) 1.4.5+ and Node 22+.

```bash
bun install
bun run dev        # http://localhost:3000 (reads the production API; nothing writes to it)
bun run check      # format, lint, typecheck, skill checks, unit tests
bun run verify     # check + build + Playwright e2e
```

To work against a local database instead: `bun run setup` (local D1 + seed), `bun run dev:api`, then `SIGNAL_API_URL=http://localhost:8787 bun run dev`.

## Update content

Content lives in `content/*.json` (and `content/posts/*.md`). Edit, then:

```bash
bun run content:sql
cd worker && bunx wrangler d1 execute DB --remote --file=seed/content.sql
```

The site picks changes up within an hour, or immediately with `POST /api/revalidate` (needs `REVALIDATE_SECRET` set in Vercel).

## Environment

| Variable                     | Where  | Default                                   |
| ---------------------------- | ------ | ----------------------------------------- |
| `SIGNAL_API_URL`             | server | `https://signal-api.dhruv575.workers.dev` |
| `NEXT_PUBLIC_SIGNAL_IMG_URL` | public | same Worker                               |
| `NEXT_PUBLIC_SITE_URL`       | public | `https://www.thesign.al`                  |
| `REVALIDATE_SECRET`          | server | unset (revalidate endpoint disabled)      |

Agent and contributor guidance: [AGENTS.md](AGENTS.md).
