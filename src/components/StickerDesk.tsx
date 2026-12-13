"use client";
// The front cover's stickers come off: drag one anywhere on the cover and let go (a quick fling carries on and bounces
// off the edges). Purely a pointer toy on top of the server-rendered list: each sticker is still a link, so a tap
// without a drag opens its project. Stickers take touches directly (touch-action: none), so on a phone you drag
// with your finger; swiping on the cover around them still scrolls. "put them back" tidies up.
// Reduced motion: no flinging; stickers stay where they're dropped.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { Button } from "@/ui/primitives";
import { Hand } from "@/ui/zine";

interface Body {
  el: HTMLElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  tilt: number;
  baseTilt: number;
}

const SLOP = 5;
const FRICTION = 0.9;
const BOUNCE = 0.45;

function paint(b: Body) {
  b.el.style.setProperty("--dx", `${b.x.toFixed(1)}px`);
  b.el.style.setProperty("--dy", `${b.y.toFixed(1)}px`);
  b.el.style.setProperty("--tilt", `${b.tilt.toFixed(1)}deg`);
}

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function StickerDesk({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const bodies = useRef(new Map<HTMLElement, Body>());
  const z = useRef(2);
  const frame = useRef(0);
  const [moved, setMoved] = useState(false);

  const body = useCallback((el: HTMLElement): Body => {
    let b = bodies.current.get(el);
    if (!b) {
      const tilt = Number.parseFloat(el.style.getPropertyValue("--tilt")) || 0;
      b = { el, x: 0, y: 0, vx: 0, vy: 0, tilt, baseTilt: tilt };
      bodies.current.set(el, b);
    }
    return b;
  }, []);

  /** How far a sticker may move each way and stay on the cover. */
  const limits = useCallback((b: Body) => {
    const bounds = (root.current?.closest("[data-desk-bounds]") ?? root.current)!.getBoundingClientRect();
    const r = b.el.getBoundingClientRect();
    const left = r.left - b.x;
    const top = r.top - b.y;
    return { minX: bounds.left - left, maxX: bounds.right - (left + r.width), minY: bounds.top - top, maxY: bounds.bottom - (top + r.height) };
  }, []);

  /** Momentum and bounces for every sticker still moving; one rAF loop for all of them. */
  const run = useCallback(() => {
    cancelAnimationFrame(frame.current);
    const step = () => {
      let moving = false;
      for (const b of bodies.current.values()) {
        if (b.el.dataset.lifted || (Math.abs(b.vx) < 0.15 && Math.abs(b.vy) < 0.15)) continue;
        moving = true;
        const l = limits(b);
        b.x += b.vx;
        b.y += b.vy;
        if (b.x < l.minX || b.x > l.maxX) {
          b.x = Math.min(l.maxX, Math.max(l.minX, b.x));
          b.vx *= -BOUNCE;
        }
        if (b.y < l.minY || b.y > l.maxY) {
          b.y = Math.min(l.maxY, Math.max(l.minY, b.y));
          b.vy *= -BOUNCE;
        }
        b.tilt += b.vx * 0.35;
        b.vx *= FRICTION;
        b.vy *= FRICTION;
        paint(b);
      }
      if (moving) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, [limits]);

  const lift = useCallback((b: Body) => {
    b.el.dataset.moved = "";
    b.el.dataset.lifted = "";
    b.el.style.zIndex = String(++z.current);
    b.vx = b.vy = 0;
    setMoved(true);
  }, []);

  const tidy = () => {
    cancelAnimationFrame(frame.current);
    for (const b of bodies.current.values()) {
      b.el.dataset.tidying = "";
      b.x = b.y = b.vx = b.vy = 0;
      b.tilt = b.baseTilt;
      paint(b);
      b.el.style.zIndex = "";
      window.setTimeout(() => {
        delete b.el.dataset.tidying;
        delete b.el.dataset.moved;
      }, 450);
    }
    setMoved(false);
  };

  // Pointer handling, delegated on the desk so the server-rendered list stays as it is.
  useEffect(() => {
    const desk = root.current;
    if (!desk) return;
    let active: {
      b: Body;
      id: number;
      sx: number;
      sy: number;
      ox: number;
      oy: number;
      lifted: boolean;
      last: { x: number; y: number; t: number }[];
    } | null = null;
    let swallowClick = false;

    const onDown = (e: PointerEvent) => {
      const el = (e.target as Element).closest<HTMLElement>(".sticker-spot");
      if (!el || !desk.contains(el) || (e.pointerType === "mouse" && e.button !== 0)) return;
      const b = body(el);
      active = {
        b,
        id: e.pointerId,
        sx: e.clientX,
        sy: e.clientY,
        ox: b.x,
        oy: b.y,
        lifted: false,
        last: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }],
      };
    };

    const onMove = (e: PointerEvent) => {
      if (!active || e.pointerId !== active.id) return;
      const dx = e.clientX - active.sx;
      const dy = e.clientY - active.sy;
      if (!active.lifted) {
        if (Math.hypot(dx, dy) < SLOP) return;
        active.lifted = true;
        lift(active.b);
      }
      const b = active.b;
      const l = limits(b);
      b.x = Math.min(l.maxX, Math.max(l.minX, active.ox + dx));
      b.y = Math.min(l.maxY, Math.max(l.minY, active.oy + dy));
      b.tilt += (0 - b.tilt) * 0.2;
      paint(b);
      active.last.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
      if (active.last.length > 5) active.last.shift();
    };

    const onUp = (e: PointerEvent) => {
      if (!active || e.pointerId !== active.id) return;
      const a = active;
      active = null;
      if (!a.lifted) return;
      swallowClick = true;
      window.setTimeout(() => (swallowClick = false), 0);
      const b = a.b;
      delete b.el.dataset.lifted;
      const first = a.last[0]!;
      const last = a.last.at(-1)!;
      const dt = Math.max(16, last.t - first.t);
      // Settle at a new angle; a throw carries on (px per frame) unless motion is reduced.
      b.tilt = b.tilt + (Math.random() - 0.5) * 24;
      if (!reducedMotion() && e.type === "pointerup") {
        b.vx = ((last.x - first.x) / dt) * 16;
        b.vy = ((last.y - first.y) / dt) * 16;
        run();
      }
      paint(b);
    };

    // A finger on a sticker moves the sticker, never the page (backs up touch-action: none for older Safari).
    const onTouchMove = (e: TouchEvent) => {
      if (active) e.preventDefault();
    };
    const onClick = (e: MouseEvent) => {
      if (!swallowClick) return;
      e.preventDefault();
      e.stopPropagation();
      swallowClick = false;
    };
    const noNativeDrag = (e: Event) => e.preventDefault();
    const onContextMenu = (e: Event) => {
      if (active) e.preventDefault();
    };

    desk.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    desk.addEventListener("touchmove", onTouchMove, { passive: false });
    desk.addEventListener("click", onClick, true);
    desk.addEventListener("dragstart", noNativeDrag);
    desk.addEventListener("contextmenu", onContextMenu);
    return () => {
      desk.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      desk.removeEventListener("touchmove", onTouchMove);
      desk.removeEventListener("click", onClick, true);
      desk.removeEventListener("dragstart", noNativeDrag);
      desk.removeEventListener("contextmenu", onContextMenu);
      cancelAnimationFrame(frame.current);
    };
  }, [body, limits, run, lift]);

  return (
    <div ref={root}>
      {children}
      <div className="relative z-1 mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-cover-ink md:absolute md:right-of-desk md:bottom-2 md:mt-0">
        <Hand size="sm" tone="cover">
          {moved ? "what a mess" : "psst, the stickers come off. drag them around"}
        </Hand>
        {moved ? (
          <Button variant="scrawl" size="hand" onClick={tidy}>
            put them back
          </Button>
        ) : null}
      </div>
    </div>
  );
}
