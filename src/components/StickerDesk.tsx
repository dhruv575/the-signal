"use client";
// The front cover's stickers come off: pick one up and move it, throw it, shake the lot. Purely a pointer toy on top
// of the server-rendered list (each sticker is still a link: a tap without a drag opens its project).
//   mouse: drag straight away.   touch: press and hold ~0.2s to pick up, so a normal swipe still scrolls the page.
//   "shake them up", or shaking the phone, scatters them; "put them back" tidies. Android needs no permission; iPhones
//   ask once, on the first sticker dropped or the button, whichever comes first.
// Reduced motion: no throwing or bouncing; stickers stay where they're dropped and scatter without animating.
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

const HOLD_MS = 200;
const SLOP = 8;
const FRICTION = 0.9;
const BOUNCE = 0.45;

function paint(b: Body) {
  b.el.style.setProperty("--dx", `${b.x.toFixed(1)}px`);
  b.el.style.setProperty("--dy", `${b.y.toFixed(1)}px`);
  b.el.style.setProperty("--tilt", `${b.tilt.toFixed(1)}deg`);
}

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** iOS asks once for motion access and only from a tap; after that a real shake scatters the stickers. */
let askedMotion = false;
function askForMotion() {
  if (askedMotion) return;
  askedMotion = true;
  const Motion = window.DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
  if (typeof Motion?.requestPermission === "function") void Motion.requestPermission().catch(() => {});
}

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

  const scatter = useCallback(() => {
    const still = reducedMotion();
    for (const el of root.current?.querySelectorAll<HTMLElement>(".sticker-spot") ?? []) {
      const b = body(el);
      b.el.dataset.moved = "";
      b.el.style.zIndex = String(++z.current);
      if (still) {
        const l = limits(b);
        b.x = l.minX + Math.random() * (l.maxX - l.minX);
        b.y = l.minY + Math.random() * (l.maxY - l.minY);
        b.tilt = (Math.random() - 0.5) * 40;
        paint(b);
      } else {
        const angle = Math.random() * Math.PI * 2;
        const speed = 18 + Math.random() * 22;
        b.vx = Math.cos(angle) * speed;
        b.vy = Math.sin(angle) * speed;
      }
    }
    setMoved(true);
    if (!still) run();
  }, [body, limits, run]);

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
      touch: boolean;
      sx: number;
      sy: number;
      ox: number;
      oy: number;
      lifted: boolean;
      hold: number;
      last: { x: number; y: number; t: number }[];
    } | null = null;
    let swallowClick = false;

    const onDown = (e: PointerEvent) => {
      const el = (e.target as Element).closest<HTMLElement>(".sticker-spot");
      if (!el || !desk.contains(el) || (e.pointerType === "mouse" && e.button !== 0)) return;
      const b = body(el);
      const touch = e.pointerType !== "mouse";
      active = {
        b,
        id: e.pointerId,
        touch,
        sx: e.clientX,
        sy: e.clientY,
        ox: b.x,
        oy: b.y,
        lifted: false,
        hold: 0,
        last: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }],
      };
      if (touch) {
        const a = active;
        a.hold = window.setTimeout(() => {
          a.lifted = true;
          lift(a.b);
          navigator.vibrate?.(8);
        }, HOLD_MS);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!active || e.pointerId !== active.id) return;
      const dx = e.clientX - active.sx;
      const dy = e.clientY - active.sy;
      if (!active.lifted) {
        if (Math.hypot(dx, dy) < (active.touch ? SLOP : 4)) return;
        if (active.touch) {
          // Moved before the hold finished: it's a scroll, not a pick-up.
          clearTimeout(active.hold);
          active = null;
          return;
        }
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
      clearTimeout(active.hold);
      const a = active;
      active = null;
      if (!a.lifted) return;
      // Dropping the first sticker is the tap iOS needs before it allows shaking.
      if (a.touch) askForMotion();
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

    // While a sticker is held on a phone, the finger moves the sticker, not the page.
    const onTouchMove = (e: TouchEvent) => {
      if (active?.lifted) e.preventDefault();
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

  // A real shake scatters them too (Android straight away; iPhone once motion access is allowed below).
  useEffect(() => {
    let lastShake = 0;
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a) return;
      const force = Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0);
      if (force > 28 && e.timeStamp - lastShake > 1200) {
        lastShake = e.timeStamp;
        scatter();
      }
    };
    window.addEventListener("devicemotion", onMotion);
    return () => window.removeEventListener("devicemotion", onMotion);
  }, [scatter]);

  const shake = () => {
    askForMotion();
    scatter();
  };

  return (
    <div ref={root}>
      {children}
      <div className="relative z-1 mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-cover-ink md:absolute md:right-0 md:bottom-0 md:mt-0">
        <Hand size="sm" tone="cover">
          {moved ? "what a mess" : "psst, the stickers come off"}
        </Hand>
        <Button variant="scrawl" size="hand" onClick={moved ? tidy : shake}>
          {moved ? "put them back" : "shake them up"}
        </Button>
      </div>
    </div>
  );
}
