// The header is a torn strip of paper taped across the top of the desk: the logo is a sticker, the name is cut
// from scraps, and each section is a paper tab. Sticky, under the iOS status bar (mobile-web M11).
import Image from "next/image";

import { PRIMARY_NAV } from "@/lib/site";
import { Paper } from "@/ui/zine";

import { SecretLogo } from "./delight/SecretLogo";
import { MobileMenu } from "./MobileMenu";
import { NavLink } from "./NavLink";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 pt-safe">
      {/* The strip itself: torn along the bottom. Behind the content, so the fixed menu isn't trapped by its filter. */}
      <Paper seed="header-strip" stock="white" tilt={0} torn={["bottom"]} wrapClassName="absolute inset-x-0 top-0 -bottom-2" className="h-full" />
      <div className="shell on-paper relative flex h-header items-center justify-between gap-4">
        <SecretLogo className="press -ml-1 flex min-h-tap items-center gap-2.5 rounded-sm px-1">
          <Image src="/brand/logo.png" alt="" width={40} height={40} preload className="size-10 -rotate-6 rounded-full shadow-paper" />
          <span className="translate-y-0.5 font-display text-20 leading-none tracking-n010 text-paper-ink">The Signal</span>
        </SecretLogo>
        <nav aria-label="Primary" className="hidden items-center gap-2 md:flex">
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
