"use client";
// A rubber stamp on the Anti-Resume's failure sections. It thumps down the first time its section scrolls
// into view (and the sheet jolts a little). Decorative: the section's heading already says what it is.
// Without JS, or with reduced motion, it is simply there.
import { useEffect, useRef } from "react";

import type { SectionKey } from "@/lib/types";

const STAMPS: Partial<Record<SectionKey, string>> = {
  companiesRejectedFrom: "Rejected",
  clubsRejectedFrom: "Rejected",
  thingsIsworeIdFinish: "Unfinished",
  everydayLs: "Took the L",
  endOfTheWorld: "Survived",
};

export function RejectStamp({ section }: { section: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const text = STAMPS[section as SectionKey];

  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    // Only hide it once JS is here to bring it back.
    el.dataset.armed = "";
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        delete el.dataset.armed;
        el.dataset.landed = "";
        // The sheet takes the hit a beat after the stamp lands.
        el.closest(".paper")?.animate(
          [{ translate: "0 0" }, { translate: "0 2px", rotate: "0.4deg" }, { translate: "0 -1px", rotate: "-0.2deg" }, { translate: "0 0", rotate: "0deg" }],
          { duration: 220, delay: 170, easing: "ease-out" },
        );
      },
      { threshold: 0.55 },
    );
    io.observe(el.closest(".paper") ?? el);
    return () => io.disconnect();
  }, []);

  if (!text) return null;
  return (
    <span ref={ref} aria-hidden className="reject-stamp">
      {text}
    </span>
  );
}
