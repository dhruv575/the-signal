// The back cover of the zine: navy leather, the elastic strap, and the "if lost, please return to" card from
// Humans of Penn. Site links are label-maker strips stuck to the cover.
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";

import { PRIMARY_NAV, PROJECT_NAV, SITE, SOCIALS } from "@/lib/site";
import { Icon } from "@/ui/primitives";
import { Hand, Paper, tiltFor } from "@/ui/zine";

export function SiteFooter() {
  return (
    <Paper as="footer" seed="back-cover" stock="cover" tilt={0} torn={["top"]} wrapClassName="mt-16 md:mt-20" className="overflow-hidden">
      <span aria-hidden className="cover-strap right-6 md:right-16" />
      <div className="shell relative flex flex-col gap-12 py-16 md:flex-row md:items-start md:justify-between">
        <Paper seed="lost-card" stock="lined-plain" pad="md" tape="top" tilt={2} className="max-w-md">
          <p className="type text-15 leading-130">If lost, please return to:</p>
          <Hand as="p" size="md" tone="ink" className="mt-2">
            the people who make this place feel a little less lonely and a little more like home ♡
          </Hand>
          <div className="mt-6 flex items-center gap-4">
            <Image src="/brand/logo.png" alt="" width={56} height={56} className="size-14 rotate-6 rounded-full shadow-paper" />
            <div className="flex flex-col">
              <Link
                href={SOCIALS[0].href}
                target="_blank"
                rel="noopener noreferrer"
                className="pen-link flex min-h-tap items-center text-16 font-medium md:min-h-8"
              >
                @signal.penn
              </Link>
              <span className="text-14 text-paper-muted">{SITE.name}, University of Pennsylvania</span>
            </div>
          </div>
        </Paper>
        <div className="flex flex-wrap gap-x-12 gap-y-8 md:mr-24">
          <FooterColumn title="The zine" items={PRIMARY_NAV} />
          <FooterColumn title="Projects" items={PROJECT_NAV} />
          <FooterColumn title="Members" items={[{ label: "Sign in", href: "/admin" }]} />
          <div className="flex flex-col gap-2">
            <Hand as="p" size="md" tone="yellow">
              Elsewhere
            </Hand>
            <div className="-ml-3 flex gap-1">
              {SOCIALS.map((s) => (
                <Link
                  key={s.href}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="press flex size-tap items-center justify-center rounded-sm text-cover-ink hover:bg-band-deep"
                >
                  <Icon name={s.icon} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="pb-safe-0" />
    </Paper>
  );
}

function FooterColumn({ title, items }: { title: string; items: { label: string; href: string }[] }) {
  return (
    <div className="flex flex-col items-start gap-2">
      <Hand as="p" size="md" tone="yellow">
        {title}
      </Hand>
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          style={{ "--tilt": `${tiltFor(`footer${i.href}`, 1.8)}deg` } as CSSProperties}
          className="press type tilt flex min-h-tap items-center bg-paper-ink px-2.5 text-14 text-paper shadow-paper hover:bg-band-deep md:min-h-9"
        >
          {i.label}
        </Link>
      ))}
    </div>
  );
}
