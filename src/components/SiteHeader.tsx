// Sticky site header: wordmark, primary nav on desktop, menu sheet on phones (MobileMenu).
// Sits under the iOS status bar with a safe-area inset (mobile-web M11).
import Image from "next/image";
import Link from "next/link";

import { PRIMARY_NAV } from "@/lib/site";

import { MobileMenu } from "./MobileMenu";
import { NavLink } from "./NavLink";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg pt-safe">
      <div className="shell flex h-header items-center justify-between gap-4">
        <Link href="/" className="press -ml-2 flex min-h-tap items-center gap-2.5 rounded-md px-2" aria-label="The Signal, home">
          <Image src="/brand/logo.png" alt="" width={32} height={32} preload className="size-8" />
          <span className="text-17 font-semibold tracking-n020">The Signal</span>
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {PRIMARY_NAV.map((item) => (
            <NavLink key={item.href} href={item.href}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <MobileMenu />
      </div>
    </header>
  );
}
