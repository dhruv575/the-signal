---
name: react-design
description: React component and visual design rules for the site (Next.js App Router, React 19, Server Components, Tailwind v4 tokens). Use when creating or editing anything under src/: components, routes, styles, copy; and when reviewing a diff for state, effects, accessibility or visual consistency.
---

# React design

Visual language and React practices. Component reuse and polish live in the `ui` skill; App Router mechanics in `nextjs`. Components are **Server Components by default**; `"use client"` only on leaves that need state, effects or event handlers.

## Rules

- **Compose with children and slots, not flags.** Never define components inside components (hoist to module scope, e.g. Markdown renderers); `lazy()` at module scope.
- **Keys are record identity** (`p.slug`, `m.id`), never the index. Fixed positional lists may disable with a reason.
- **State.** Colocate it; shareable state goes in the URL; server data arrives as props from the route. Derive during render; effects only for external systems (timers, observers, scroll lock); user writes in handlers.
  - Do: `const shown = filterPeople(people, value)`. Don't: `useEffect(() => setShown(filterPeople(people, value)), [value])`.
- **Numeric `&&` guard**: `{count > 0 && …}`, not `{count && …}`.
- **Visual.** Tokens only (`text-muted`, `bg-surface`, `bg-brand`; no hex, no `gray-500`). Alegreya Sans for body text and Special Elite for headings, the px type scale (`text-15`), `num` for figures. Sentence case; no eyebrows, overlines or tracked uppercase. No decorative shadows, gradients or glows (`shadow-dialog` only on dialogs). One easing (`var(--ease)`), 150–250 ms, transform/opacity/color, no `transition-all`. Separators are `<Sep />` or `" | "`, never `·`/`•`.
  - Do: `className="text-13 text-muted"`. Don't: `className="text-xs uppercase tracking-widest text-gray-400 shadow-lg"`.
- **Accessibility.** Visible focus everywhere; labelled inputs and icon buttons; AA contrast in both themes; `button` for actions, `Link` for navigation; one `h1` per page; landmarks and labelled sections; state not by color alone (`aria-pressed`, `aria-current`).

## Checklist

- [ ] D2 No components defined inside components; lazy factories at module scope
- [ ] D3 List keys are stable ids
- [ ] D4 No `useEffect` for derived state or fetching; effects only sync external systems
- [ ] D5 Server data comes from the route as props; local state colocated; shareable state in the URL
- [ ] D7 No numeric `&&` rendering `0`
- [ ] D9 No raw colors in components (tokens only; metadata literals live in `src/lib/brand.ts`)
- [ ] D10 Alegreya Sans for body text and Special Elite for headings, sentence case, no eyebrows or uppercase labels
- [ ] D11 No decorative shadows or gradients
- [ ] D12 One easing; transitions 150–250 ms; no `transition-all`
- [ ] D13 Focus visible everywhere
- [ ] D14 Inputs and icon buttons are labelled
- [ ] D15 AA contrast in light and dark
- [ ] D16 Semantic elements and one h1; state not conveyed by color alone

Lint rules (`app/…`) and e2e specs cite these ids; follow the fix the message gives.

References: `src/styles/tokens.css`, `src/styles/app.css`, `src/ui/*`, `.agents/skills/ui/SKILL.md`.
