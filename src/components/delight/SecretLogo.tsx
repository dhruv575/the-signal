"use client";
// The header logo, with a secret: five quick taps cut "you found it" out of magazines across the page for a
// few seconds. A single tap is still just the link home.
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { Ransom } from "@/ui/zine";

const TAPS = 5;
const WINDOW_MS = 1800;

export function SecretLogo({ children, className }: { children: ReactNode; className?: string }) {
  const taps = useRef<number[]>([]);
  const [found, setFound] = useState(false);

  useEffect(() => {
    if (!found) return;
    const t = setTimeout(() => setFound(false), 3200);
    const close = (e: KeyboardEvent) => e.key === "Escape" && setFound(false);
    addEventListener("keydown", close);
    return () => {
      clearTimeout(t);
      removeEventListener("keydown", close);
    };
  }, [found]);

  return (
    <>
      <Link
        href="/"
        aria-label="The Signal, home"
        className={className}
        onClick={(e) => {
          const now = e.timeStamp;
          taps.current = [...taps.current.filter((t) => now - t < WINDOW_MS), now];
          if (taps.current.length >= TAPS) {
            e.preventDefault();
            taps.current = [];
            setFound(true);
          }
        }}
      >
        {children}
      </Link>
      {found ? (
        // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- a tap anywhere dismisses it; it also leaves on its own and on Escape
        <div className="secret-found" onClick={() => setFound(false)}>
          <p role="status" className="sr-only">
            You found it.
          </p>
          <Ransom text="you found it" size="xl" boil className="justify-center text-center" />
        </div>
      ) : null}
    </>
  );
}
