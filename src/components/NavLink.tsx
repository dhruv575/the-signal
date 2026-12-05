"use client";
// A header link that marks the current section with aria-current and an underline (not color alone, D16).
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { cx } from "@/ui/primitives";

export function NavLink({ href, children, onNavigate }: { href: string; children: ReactNode; onNavigate?: () => void }) {
  const path = usePathname();
  const current = path === href || path.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={current ? "page" : undefined}
      className={cx(
        "press flex min-h-tap items-center rounded-md px-3 text-15 font-medium transition-ink hover:bg-surface",
        current ? "text-fg underline decoration-2 underline-offset-8" : "text-muted-strong",
      )}
    >
      {children}
    </Link>
  );
}
