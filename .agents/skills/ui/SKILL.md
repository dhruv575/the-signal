---
name: ui
description: Component architecture, reuse and the final layer of UI polish for the site. Use before creating or changing any component, page, card, header, list, empty state, menu or dialog; when two screens show the same thing differently; when a screen "looks off", feels cluttered, or wraps at phone width; and for every polish or design-review pass. Find the owning component first (`bun run ui:find <term>`), then apply the rules and checklist U1–U30.
---

# UI: reuse first, then polish

Visual language lives in `react-design`, touch and viewport mechanics in `mobile-web`, loading and images in `web-responsiveness`.

## 1. Find the owner before you build

Run `bun run ui:find "<term>"` with two or three phrasings (`--all` for the whole inventory). Read the owner and its callers, extend it with a prop, slot or named variant instead of copying it, and say in your summary which owner you reused.

## 2. Inventory

`src/ui/` holds **primitives**: domain-free building blocks. `src/components/` holds **site components** that know the content. Routes in `src/app/` compose them and own data reads.

| Need                                | Use                                                                                                                                                              | Not                                   |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Button / link styled as a button    | `Button`, or `buttonClass(variant, size)` on `Link` (`ui/primitives`)                                                                                            | ad-hoc `rounded border px-3` classes  |
| Icon                                | `Icon name=…` (add a path to `PATHS`)                                                                                                                            | inline `<svg>` in a page              |
| Inline metadata separator           | `Sep`                                                                                                                                                            | `·` or `•`                            |
| Any image                           | `Img` (`ui/image`: next/image, reserved box, initials fallback)                                                                                                  | `<img>`, `next/image` directly        |
| Single-choice filter row            | `FilterChips` (`ui/chips`)                                                                                                                                       | a hand-rolled radiogroup              |
| Empty state                         | `EmptyAction` (`ui/feedback`)                                                                                                                                    | dashed "nothing here" boxes           |
| Static skeleton lane / loading area | `SkeletonBlock`, `LoadingRegion` (`ui/feedback`)                                                                                                                 | `animate-pulse`, "Loading…" text      |
| Page title + intro                  | `PageHeader`                                                                                                                                                     | a second h1 style                     |
| Project tile / grid                 | `ProjectCard`, `ProjectGrid`                                                                                                                                     | per-page cards                        |
| Anti-Resume person tile / grid      | `PersonCard`, `PersonGrid`, `personLine()`                                                                                                                       | per-page markup                       |
| Filterable people grid              | `PeopleBrowser`                                                                                                                                                  | —                                     |
| Team member grid                    | `TeamGrid`                                                                                                                                                       | —                                     |
| Article in a list                   | `PostRow`, `formatDate()`                                                                                                                                        | —                                     |
| Site chrome                         | `SiteHeader`, `NavLink`, `MobileMenu`, `SiteFooter`                                                                                                              | page-level navs                       |
| Form field, input, select, chips    | `Field`, `TextInput`, `TextArea`, `Select`, `ChipGroup`/`ToggleChip`, `FormMessage` (`ui/form`)                                                                  | hand-styled `<input>`                 |
| Project page media                  | `ProjectVideos`, `ProjectPhotos`, `ProjectInstagram` (`components/ProjectMedia`), `YouTubeFacade` (click-to-load player)                                         | raw iframes, embed scripts            |
| Project sticker / member badges     | `BadgeArt`, `BADGES` (`Stickers`), `ProjectBadges`                                                                                                               | per-card drawings                     |
| An article (site and preview)       | `ArticleView`, `PostBody` (editor document or Markdown)                                                                                                          | a second article layout               |
| Admin chrome / profile editor       | `AdminShell` (+ `AdminHeading`, `AdminCard`, `ADMIN_LIST`), `ProfileForm`, `ProjectForm`, `PostEditor` (`components/admin`); plain palette in `styles/admin.css` | zine pieces (Paper, Ransom) in /admin |

Keep this table current: a new shared component adds a row in the same change.

## 3. Rules

- **Components.** One component per pattern. New looks are named variants on the owner; call-site `className` is for layout only (`shadcn/no-restyle`). Slots over boolean flags. No raw control styling or raw colors outside `src/ui`. Delete what you replace.
- **Hierarchy.** One primary action per region. Related actions in one row of equal-height buttons that never wraps at 390px; icon-only only for universal actions, with `aria-label`. Labels name the result, in sentence case.
- **Chrome.** No decorative taglines; everything inside the `.shell` content width; header aligned to it.
- **Content.** Whole cards and rows are one link (full tap target). Images reserve their ratio and fall back to initials. Filters work locally and keep their counts.
- **Feedback.** Dialogs scale + fade; menus drop from their edge; nothing spawns from nowhere; reduced motion honored.

## 4. Visual check

Run `bun scripts/shots.ts <url>` (phone 390x664 dark, desktop 1280x800 light, every route) and look at every changed screen in `docs/design/`. Fix and re-shoot.

## Checklist

- [ ] U1 Ran `bun run ui:find` (2+ phrasings) before creating a component; reused or extended the owner
- [ ] U2 One component per pattern
- [ ] U4 New looks are named variants on the owner; call-site `className` only for layout
- [ ] U5 No raw `<button>`/`<input>`/`<select>` styling or raw colors outside `src/ui` (raw button only with `buttonClass` or a documented custom control)
- [ ] U7 Replaced components, exports and CSS are deleted
- [ ] U8 The inventory table lists any new shared component
- [ ] U9 One visually primary action per region
- [ ] U10 Related actions in one row; nothing wraps at 390px
- [ ] U11 Icon-only only for universal actions, each with `aria-label`
- [ ] U13 Button labels name the result, sentence case
- [ ] U19 Metadata separated by `Sep` only
- [ ] U20 Cards and rows are full-width tap targets that navigate
- [ ] U21 Empty states use `EmptyAction` with a next step
- [ ] U22 Images reserve aspect ratio and fall back to a generated placeholder
- [ ] U24 Filters work locally; counts never flicker
- [ ] U25 No toast or banner for a result the user can already see
- [ ] U29 Screenshots at 390 dark and 1280 light for every changed screen, looked at and fixed
- [ ] U30 Accessibility baseline (labels, one h1, labelled sections, 44px targets, state not color-only)

Lint rules (`app/…`, `shadcn/…`) cite these ids; follow the fix the message gives.

References: `scripts/ui-find.ts`, `scripts/shots.ts`, `src/ui/*`.
