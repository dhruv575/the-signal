# AGENTS.md

Guidance for coding agents (Claude Code, Codex, Cursor) working on The Signal's website. Read this before changing anything.

## What this is

The Signal is a student collective at Penn. This site shows its projects: the Anti-Resume (people's failures and lessons, one page each), Confessions on Locust, Penn Through My Eyes (disposable-camera photos), articles and the team.

| Piece   | Where                                                                                     |
| ------- | ----------------------------------------------------------------------------------------- |
| Site    | Next.js 16 App Router (`src/`), deployed to **Vercel** from GitHub (www.thesign.al)       |
| Content | Cloudflare **D1** `signal-db`, read through the **signal-api** Worker (`worker/`)         |
| Images  | Cloudflare **R2** `signal-assets`, served by the same Worker at `/img/<key>`              |
| Admin   | `/admin` (Next, signed in) -> server actions -> Worker `/admin/*` (sessions, edits)       |
| Styling | Tailwind v4 with design tokens (`src/styles/tokens.css`), Alegreya Sans and Special Elite |
| Tooling | Bun (installs, scripts, `bun test`), oxlint + oxfmt, Playwright                           |

Pages prerender to static HTML from cached reads (`'use cache'`, hourly). Members sign in at **/admin** to edit their profile and write articles; co-directors also manage people, projects and publishing. Those edits go through server actions to the Worker's `/admin/*` API (`worker/src/admin.ts`), which writes D1, and refresh the affected cache tags.

**Source of truth.** D1 owns `member`, `project`, `member_project`, `post`, `post_author` and `users` (edited in /admin). `content/members.json`, `projects.json` and `posts.json` only bootstrap an empty database (`bootstrap.sql`, insert-only). The read-only content (Anti-Resume people, confessions, photos) still comes from `content/*.json` (`content.sql`, full reload).

## Your role

You own quality. Nothing reaches the user until you have checked it yourself:

1. `bun run check` passes after every change (format, lint, typecheck, skill consistency, unit tests).
2. `bun run verify` passes before handing over (check + production build + Playwright e2e at phone and desktop).
3. Screenshot what you changed (`bun scripts/shots.ts <url>`: 390px dark and 1280px light) and look at the images.
4. Report honestly what you verified and how, and what you couldn't (for example "needs a real iPhone").

## Skills

Repo skills live in `.agents/skills/<name>/SKILL.md`. Load the ones the work needs, then audit your change against their checklists.

| Skill                | Load when                                                                                          |
| -------------------- | -------------------------------------------------------------------------------------------------- |
| `ui`                 | Any UI work. Load first. Find the owning component (`bun run ui:find <term>`) before building one. |
| `react-design`       | Components, tokens, state and effects, accessibility.                                              |
| `nextjs`             | Routes, layouts, data reads, caching and revalidation, proxy, next.config.                         |
| `web-responsiveness` | Loading, images, links and navigation speed, layout shift, client JS cost.                         |
| `mobile-web`         | Anything a phone user touches: menu, dialogs, carousels, safe areas, motion, PWA metadata.         |
| `seo`                | Public routes, titles and descriptions, sitemap/robots, structured data, share images, 404s.       |
| `optimizing-queries` | Any SQL, migration or Worker route in `worker/`.                                                   |

**Enforcement.** The skill rules that catch real bugs are lint rules (`app/…` in `lint/app-plugin`, plus `shadcn/…` design-token rules) and Playwright specs. Lint messages cite the rule (e.g. `mobile-web M5`): follow the message and fix the code. Disable only for a deliberate exception, with the reason: `// oxlint-disable-next-line <rule> -- <why>`. `bun scripts/check-skills.ts` fails if a lint message cites a rule id its skill doesn't define.

**Next.js 16 differs from older versions.** Read the bundled docs in `node_modules/next/dist/docs/` before using an API you haven't used in this repo.

## Commands

```bash
bun install                 # dependencies
bun run dev                 # http://localhost:3000, reading the production API (read-only)
bun run dev:api             # local Worker on :8787 with local D1; then SIGNAL_API_URL=http://localhost:8787 bun run dev
                            # (needed to try /admin locally: signing in against production is real)
bun run check               # fast gate after every change
bun run verify              # everything; required before handing over
bun run ui:find <term>      # find the owner of a UI pattern
bun scripts/shots.ts <url>  # screenshots of every route into docs/design/
```

Content and Cloudflare (only when asked; these change production data):

```bash
bun run content:sql                                   # content/*.json -> worker/seed/content.sql + bootstrap.sql
bun run db:seed                                       # load both into the local D1 (logins use DEFAULT_PASSWORD from worker/.dev.vars)
cd worker && bunx wrangler d1 execute DB --remote --file=seed/content.sql   # reload read-only content in production
cd worker && bunx wrangler d1 execute DB --remote --file=seed/bootstrap.sql # insert-only: never overwrites /admin edits
cd worker && bunx wrangler secret put DEFAULT_PASSWORD                        # shared first-login password (new people, resets)
bun scripts/upload-assets.ts --from <dir> --remote    # photos/site images -> R2
bun scripts/mirror-images.ts --remote                 # external image URLs in content -> R2
bun run api:deploy                                    # deploy the Worker
curl -X POST https://www.thesign.al/api/revalidate -H "authorization: Bearer $REVALIDATE_SECRET"   # refresh the site now
```

## Where things live

```
src/app/         routes (page.tsx per route), layout, metadata files (sitemap, robots, manifest, icons), api/revalidate
src/app/admin/   signed-in pages and actions.ts (every /admin change goes through these server actions)
src/components/  site components that know the content (PersonCard, ProjectCard, SiteHeader, ...); admin/ for /admin
src/ui/          domain-free primitives (Button, Icon, Img, FilterChips, EmptyAction, form controls)
src/lib/         api.ts (cached reads), admin.ts (signed-in calls, server-only), types.ts (shared with the Worker), seo.ts, site.ts, image.ts
src/styles/      tokens.css (design tokens), app.css (Tailwind theme, utilities, prose)
src/proxy.ts     real 404s for unknown slugs
worker/          signal-api: public routes (src/index.ts), /admin routes (src/admin.ts), passwords and sessions (src/auth.ts),
                 every SQL query (src/db.ts), migrations/
content/         read-only content and the bootstrap for D1 (JSON + post Markdown); private/ is gitignored (member logins)
scripts/         seed, asset upload/mirror, icons, screenshots, ui-find, check-skills
lint/            oxlint plugin enforcing the skills
e2e/ test/       Playwright specs and bun unit tests
```

## Conventions

- Server Components by default; `"use client"` only on interactive leaves.
- All reads in `src/lib/api.ts`; all SQL in `worker/src/db.ts`; shared shapes in `src/lib/types.ts` (change these first).
- Tokens only for color; type scale in px (`text-15`); 44px touch targets (`min-h-tap`).
- Image references are R2 keys (`people/<slug>.jpg`); resolve with `imageUrl()` / render with `<Img>`.

## Security basics

- No secrets in git. `REVALIDATE_SECRET` lives in Vercel env; `DEFAULT_PASSWORD` is a Worker secret (and `worker/.dev.vars` locally); Cloudflare access is the user's own `wrangler login`. Never ask for tokens or passwords.
- Member emails live only in D1 `users` and the gitignored `content/private/`; never in `content/*.json`, the public API, pages or logs. The repo is public.
- Passwords are PBKDF2 hashes (`worker/src/auth.ts`); sessions are a random token in an httpOnly cookie scoped to `/admin`, stored hashed. Every `/admin` route checks the session and the role (member: own profile and own drafts; director: everything).
- SQL always binds values. The public `/api/*` selects no private fields (submission emails are not stored).
- Never run `--remote`, `wrangler deploy` or push to `main` unless the user asked.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
