// The /admin frame: a plain top bar (logo, sections, view site, sign out) over a white page. No zine here:
// admin.css swaps the palette while this shell is on the page. Every admin page renders inside it.
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { signOut } from "@/app/admin/actions";
import { NavLink } from "@/components/NavLink";
import type { Viewer } from "@/lib/types";
import { Img } from "@/ui/image";
import { buttonClass, cx } from "@/ui/primitives";

function sections(viewer: Viewer) {
  return [
    { href: "/admin", label: "Overview", exact: true },
    { href: "/admin/profile", label: "Profile" },
    { href: "/admin/posts", label: "Articles" },
    ...(viewer.role === "director"
      ? [
          { href: "/admin/confessions", label: "Confessions" },
          { href: "/admin/people", label: "People" },
          { href: "/admin/projects", label: "Projects" },
        ]
      : []),
  ];
}

export function AdminShell({ viewer, nav = true, children }: { viewer?: Viewer | null; nav?: boolean; children: ReactNode }) {
  const links = viewer && nav ? sections(viewer) : [];
  return (
    <div className="admin flex min-h-svh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-fg focus:px-4 focus:py-3 focus:text-bg"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-line bg-bg pt-safe">
        <div className="shell flex h-header items-center gap-6">
          <Link href={viewer ? "/admin" : "/admin/login"} className="press -ml-1 flex min-h-tap shrink-0 items-center gap-2 rounded-md px-1">
            <Image src="/brand/logo.png" alt="" width={28} height={28} className="size-7 rounded-full" />
            <span className="text-16 font-semibold tracking-n010">The Signal</span>
          </Link>
          {links.length > 0 ? (
            <nav aria-label="Admin" className="hidden md:block">
              <ul className="flex items-center gap-1">
                {links.map((l) => (
                  <li key={l.href}>
                    <NavLink href={l.href} exact={l.exact} variant="plain">
                      {l.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
          <div className="ml-auto flex items-center gap-1">
            <Link href="/" className={buttonClass("ghost", "sm", "text-muted")}>
              View site
            </Link>
            {viewer ? (
              <>
                <form action={signOut}>
                  <button type="submit" className={buttonClass("ghost", "sm", "text-muted")}>
                    Sign out
                  </button>
                </form>
                <span className="relative ml-1 size-8 shrink-0 overflow-hidden rounded-full" title={viewer.name}>
                  <Img src={viewer.photo} alt="" fallback={viewer.name} fill sizes="32px" />
                </span>
              </>
            ) : null}
          </div>
        </div>
      </header>
      {links.length > 0 ? (
        // Phones: the sections as a scrolling row under the bar (it scrolls away; the bar stays).
        <nav aria-label="Admin" className="border-b border-line md:hidden">
          <ul className="shell flex w-full gap-1 overflow-x-auto py-1.5 no-scrollbar">
            {links.map((l) => (
              <li key={l.href}>
                <NavLink href={l.href} exact={l.exact} variant="plain">
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      <main id="main" className="flex-1">
        {children}
      </main>
    </div>
  );
}

/** Page title row: a plain heading, an optional line under it, and the page's main action on the right. */
export function AdminHeading({
  title,
  description,
  action,
  back,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-8 flex flex-col gap-2">
      {back ? (
        <Link
          href={back.href}
          className="press -ml-1 inline-flex min-h-tap items-center gap-1 self-start rounded-md px-1 text-14 font-medium text-muted hover:text-fg md:min-h-8"
        >
          <span aria-hidden>←</span> {back.label}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-28 leading-115 font-semibold tracking-n020 md:text-32">{title}</h1>
        {action}
      </div>
      {description ? <p className="max-w-reading text-15 leading-150 text-muted">{description}</p> : null}
    </div>
  );
}

/** A bordered group on an admin page: a form section or a list. */
export function AdminCard({
  title,
  description,
  children,
  className,
  as: As = "section",
}: {
  title?: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  as?: "section" | "div";
}) {
  return (
    <As className={cx("rounded-lg border border-line bg-bg p-5 md:p-6", className)}>
      {title ? <h2 className="text-16 font-semibold">{title}</h2> : null}
      {description ? <p className="mt-1 text-14 leading-150 text-muted">{description}</p> : null}
      <div className={cx(title || description ? "mt-5" : undefined, "flex flex-col gap-5")}>{children}</div>
    </As>
  );
}

/** The bordered list used for people, projects and articles: rows divided by hairlines. */
export const ADMIN_LIST = "divide-y divide-line overflow-hidden rounded-lg border border-line";
export const ADMIN_ROW = "press flex min-h-tap items-center gap-4 px-4 py-3 transition-ink hover:bg-surface-subtle";
