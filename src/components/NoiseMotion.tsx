"use client";
// Drifts the hero's noise rows: each row shifts one letter at its own pace. Pauses off-screen and in
// background tabs; does nothing under prefers-reduced-motion (mobile-web M13).
import { useEffect, useRef } from "react";

export function NoiseMotion() {
  const ref = useRef<HTMLSpanElement>(null);

  // External system: timers + IntersectionObserver driving DOM text directly.
  useEffect(() => {
    const host = ref.current?.parentElement?.querySelector<HTMLElement>("[data-noise]");
    if (!host || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rows = [...host.children] as HTMLElement[];
    const letter = () => String.fromCharCode(97 + Math.floor(Math.random() * 26));
    let timers: number[] = [];
    const start = () => {
      if (timers.length) return;
      timers = rows.map((row) =>
        window.setInterval(
          () => {
            const t = row.textContent ?? "";
            row.textContent = letter() + t.slice(0, -1);
          },
          120 + Math.random() * 220,
        ),
      );
    };
    const stop = () => {
      timers.forEach(clearInterval);
      timers = [];
    };
    const io = new IntersectionObserver(([e]) => (e?.isIntersecting && !document.hidden ? start() : stop()));
    io.observe(host);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      stop();
    };
  }, []);

  return <span ref={ref} hidden />;
}
