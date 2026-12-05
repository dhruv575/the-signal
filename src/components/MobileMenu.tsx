"use client";
// Phone navigation: a lined index card that drops below the header in two held frames. Closes on link tap,
// Escape, or tapping the scrim. The page behind doesn't scroll while it's open; the card scrolls (mobile-web M9/M10).
import Link from "next/link";
import { useEffect, useState } from "react";

import { PRIMARY_NAV, PROJECT_NAV, SOCIALS } from "@/lib/site";
import { Button, Icon, cx } from "@/ui/primitives";
import { Hand } from "@/ui/zine";

import { NavLink } from "./NavLink";

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  // External system: the document's scroll lock and the Escape key.
  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <Button
        variant="ghost"
        size="icon"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((o) => !o)}
        className="-mr-2"
      >
        <Icon name={open ? "close" : "menu"} className="size-6" />
      </Button>
      <div
        aria-hidden
        onClick={close}
        className={cx("fixed inset-x-0 bottom-0 top-header z-30 bg-scrim transition-pop", open ? "opacity-100" : "pointer-events-none opacity-0")}
      />
      <nav
        id="mobile-menu"
        aria-label="Menu"
        data-scroll-lock
        inert={!open}
        className={cx("fixed inset-x-3 top-header z-40 mt-2 max-h-menu overflow-y-auto pb-safe-16", open ? "menu-drop" : "pointer-events-none invisible")}
      >
        <div className="paper paper-lined -rotate-1 px-6 pt-5 pb-6 pl-14">
          <Hand size="sm" tone="muted">
            Where to?
          </Hand>
          <div className="mt-1 flex flex-col">
            {PRIMARY_NAV.map((item) => (
              <NavLink key={item.href} href={item.href} onNavigate={close} variant="line">
                {item.label}
              </NavLink>
            ))}
          </div>
          <Hand as="p" size="sm" tone="muted" className="mt-4">
            Projects on this site
          </Hand>
          <div className="flex flex-col">
            {PROJECT_NAV.map((item) => (
              <NavLink key={item.href} href={item.href} onNavigate={close} variant="line">
                {item.label}
              </NavLink>
            ))}
          </div>
          <div className="mt-3 -ml-3 flex gap-1">
            {SOCIALS.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                className="press flex size-tap items-center justify-center rounded-sm text-paper-ink"
              >
                <Icon name={s.icon} />
              </Link>
            ))}
          </div>
        </div>
      </nav>
    </div>
  );
}
