---
name: mobile-web
description: Make the site feel native in mobile Safari and Chrome. Use when adding or changing anything a phone user touches: the menu, dialogs, inputs, horizontal shelves and carousels, sticky header, viewport and safe-area layout, motion, icons and PWA metadata; and whenever someone reports "zooms in", "jumps", "laggy tap", "stuck hover", "can't scroll" or "doesn't feel native".
---

# Mobile web (native feel)

Chrome device emulation is **not** a phone: keyboard, sticky hover, rubber-banding, safe areas and tap delay need hardware. Say which checks did.

## Rules

- **Focus and keyboard.** A field being typed in never remounts (no `key` tied to its value); focus happens inside the tap, never in a timer. Inputs ≥ 16px on phones; correct `type`/`inputMode`/`enterKeyHint`/`autoComplete`. Never `maximum-scale` or `user-scalable=no`; the viewport has `interactive-widget=resizes-content`.
- **Touch.** Targets ≥ 44×44 CSS px (`min-h-tap`, `size-tap`); `.press` `:active` feedback; no hover-only affordances. `touch-action: manipulation`, tap highlight off, no text selection on controls (base layer in `app.css`).
- **Menus and dialogs.** The phone menu drops from the header, locks page scroll, scrolls internally (`data-scroll-lock`), closes on link tap, Escape and scrim tap. Dialogs use native `<dialog>` (Escape, focus trap) with a scrim. Never hijack the edge swipe-back.
- **Viewport.** `viewport-fit=cover`, `env(safe-area-inset-*)` on the header and fixed chrome only (`pt-safe`, `pb-safe-*`), `svh` for content height (`min-h-svh`), `dvh` only for fixed chrome (`max-h-menu`); never `100vh`. Document height stays static while scrolling.
- **Shelves and carousels.** Native horizontal scroll with `snap-x`, bleeding to the screen edge (`-mx-gutter px-gutter`), `overscroll-x-contain`; no JS drag handlers.
- **Motion.** Ease-out, 150–250 ms, transform/opacity, start at ≥ 0.95 scale (never `scale-0`); reduced motion keeps end states only.
- **PWA metadata.** `manifest.ts`, `icon.png`, `apple-icon.png`, `favicon.ico` in `src/app`; theme-color per color scheme (`src/lib/brand.ts`).

## Checklist

| #   | Check                                                                          |
| --- | ------------------------------------------------------------------------------ |
| M1  | Typing never remounts the input (no dynamic `key` on fields)                   |
| M2  | `focus()` only synchronously inside the user gesture                           |
| M3  | Inputs ≥ 16px on phones; correct type/inputMode/enterKeyHint; no `type=number` |
| M4  | `interactive-widget=resizes-content`; zoom never disabled                      |
| M5  | Targets ≥ 44px (explicit tokens)                                               |
| M6  | `:active` press feedback; no hover-only affordances                            |
| M7  | `touch-action: manipulation`, tap highlight off, no text selection on controls |
| M9  | Menu/dialog: scroll lock, internal scroll, Escape and scrim close              |
| M10 | No swipe-back hijack; overscroll contained on inner scrollers                  |
| M11 | `svh`/`dvh` only, never `vh`; safe-area insets on fixed chrome                 |
| M12 | theme-color per scheme; manifest and icons present                             |
| M13 | Motion: ease-out, ≤ 250 ms, transform/opacity, no scale(0), reduced-motion     |
| M16 | No horizontal page scroll at 320–430px (e2e)                                   |
| M17 | Shelves snap and bleed; images lazy with `sizes`                               |
| M18 | Hardware-only items listed as "needs device" when reporting                    |
| M20 | Document height static while scrolling to the end (e2e)                        |
| M21 | No toasts for visible results                                                  |

Lint rules (`app/…`) and e2e specs cite these ids; follow the fix the message gives.

References: `src/components/MobileMenu.tsx`, `src/components/ConfessionWall.tsx`, `src/styles/app.css`, `src/app/layout.tsx`.
