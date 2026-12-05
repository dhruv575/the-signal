"use client";
// A section link: a label-maker strip, like the footer links. The current section is highlighted yellow and marked with aria-current
// and an underline (not color alone, react-design D16).
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";

import { cx } from "@/ui/primitives";
import { tiltFor } from "@/ui/zine";

export function NavLink({
  href,
  children,
  onNavigate,
  variant = "tab",
}: {
  href: string;
  children: ReactNode;
  onNavigate?: () => void;
  variant?: "tab" | "line";
}) {
  const path = usePathname();
  const current = path === href || path.startsWith(`${href}/`);
  if (variant === "line") {
    return (
      <Link
        href={href}
        onClick={onNavigate}
        aria-current={current ? "page" : undefined}
        className={cx("press hand-bold flex min-h-tap items-center text-28 leading-115 text-paper-ink", current && "underline decoration-2 underline-offset-4")}
      >
        <span className={cx(current && "highlight")}>{children}</span>
      </Link>
    );
  }
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={current ? "page" : undefined}
      style={{ "--tilt": `${tiltFor(href, 2.5)}deg` } as CSSProperties}
      className={cx(
        "press type tilt flex min-h-tap items-center px-3 text-14 shadow-paper transition-ink md:min-h-9",
        current ? "bg-highlight text-paper-ink underline decoration-2 underline-offset-4" : "bg-paper-ink text-paper hover:bg-cover-deep",
      )}
    >
      {children}
    </Link>
  );
}
