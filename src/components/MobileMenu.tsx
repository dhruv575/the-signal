"use client";
// Phone navigation: a panel that drops below the header. Closes on link tap, Escape, or tapping the scrim.
// The page behind doesn't scroll while it's open; the panel itself scrolls (mobile-web M9/M10).
import Link from "next/link";
import { useEffect, useState } from "react";

import { PRIMARY_NAV, PROJECT_NAV, SOCIALS } from "@/lib/site";
import { Button, Icon, cx } from "@/ui/primitives";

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
        className={cx(
          "fixed inset-x-0 top-header z-40 max-h-menu overflow-y-auto border-b border-line bg-bg pb-safe-16 transition-pop",
          open ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-2 opacity-0",
        )}
      >
        <div className="shell flex flex-col py-3">
          {PRIMARY_NAV.map((item) => (
            <NavLink key={item.href} href={item.href} onNavigate={close}>
              {item.label}
            </NavLink>
          ))}
          <p className="mt-4 px-3 pb-1 text-13 text-muted">Projects on this site</p>
          {PROJECT_NAV.map((item) => (
            <NavLink key={item.href} href={item.href} onNavigate={close}>
              {item.label}
            </NavLink>
          ))}
          <div className="mt-4 flex gap-1 border-t border-line pt-3">
            {SOCIALS.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                className="press flex size-tap items-center justify-center rounded-md text-muted-strong hover:bg-surface"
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
