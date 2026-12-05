import Image from "next/image";
import Link from "next/link";

import { PRIMARY_NAV, PROJECT_NAV, SITE, SOCIALS } from "@/lib/site";
import { Icon } from "@/ui/primitives";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-surface-subtle">
      <div className="shell flex flex-col gap-10 py-12 md:flex-row md:justify-between">
        <div className="flex max-w-80 flex-col gap-3">
          <div className="flex items-center gap-2.5">
            <Image src="/brand/logo.png" alt="" width={28} height={28} className="size-7" />
            <span className="text-16 font-semibold tracking-n020">{SITE.name}</span>
          </div>
          <p className="text-14 leading-150 text-muted">A student collective at the University of Pennsylvania. We are the signal in the noise.</p>
          <div className="-ml-3 flex gap-1">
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
        <div className="grid grid-cols-2 gap-x-12 gap-y-1 text-14">
          <FooterColumn title="Site" items={PRIMARY_NAV} />
          <FooterColumn title="Projects" items={PROJECT_NAV} />
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, items }: { title: string; items: { label: string; href: string }[] }) {
  return (
    <div className="flex flex-col">
      <p className="mb-1 font-medium">{title}</p>
      {items.map((i) => (
        <Link key={i.href} href={i.href} className="flex min-h-tap items-center text-muted hover:text-fg md:min-h-8">
          {i.label}
        </Link>
      ))}
    </div>
  );
}
