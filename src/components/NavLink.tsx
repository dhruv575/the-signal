"use client";
// A section link: a label-maker strip, like the footer links. The current section is highlighted yellow and marked with aria-current
// and an underline (not color alone, react-design D16).
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import type { CSSProperties, ReactNode } from "react";

import { cx } from "@/ui/primitives";
import { tiltFor } from "@/ui/zine";

interface NavLinkProps {
  href: string;
  children: ReactNode;
  onNavigate?: () => void;
  variant?: "tab" | "line" | "plain";
  /** Current only on this exact path (a section index whose children have their own links). */
  exact?: boolean;
}

// The path is unknown while prerendering routes with request-time params (/admin/posts/[id]), so usePathname
// suspends there: the link prerenders unmarked and the current marker streams in (nextjs N-series, use-pathname docs).
export function NavLink(props: NavLinkProps) {
  return (
    <Suspense fallback={<NavLinkView {...props} current={false} />}>
      <CurrentNavLink {...props} />
    </Suspense>
  );
}

function CurrentNavLink(props: NavLinkProps) {
  const path = usePathname();
  const current = path === props.href || (!props.exact && path.startsWith(`${props.href}/`));
  return <NavLinkView {...props} current={current} />;
}

function NavLinkView({ href, children, onNavigate, variant = "tab", current }: NavLinkProps & { current: boolean }) {
  if (variant === "plain") {
    // /admin: a quiet text tab; the current one sits on a grey pill and is marked bold (not color alone).
    return (
      <Link
        href={href}
        onClick={onNavigate}
        aria-current={current ? "page" : undefined}
        className={cx(
          "press flex min-h-tap items-center rounded-md px-3 text-14 whitespace-nowrap transition-ink md:min-h-9",
          current ? "bg-surface font-semibold text-fg" : "font-medium text-muted hover:bg-surface hover:text-fg",
        )}
      >
        {children}
      </Link>
    );
  }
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
