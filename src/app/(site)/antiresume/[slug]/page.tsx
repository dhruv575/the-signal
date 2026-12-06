import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";

import { RejectStamp } from "@/components/delight/RejectStamp";
import { personLine } from "@/components/PersonCard";
import { getPeople, getPerson } from "@/lib/api";
import { imageUrl } from "@/lib/image";
import { absolute, breadcrumbs, clip, jsonLd, pageMeta } from "@/lib/seo";
import { PAGE_MOTION, PAPER_OUT, personSheet } from "@/lib/transitions";
import { SECTIONS } from "@/lib/types";
import { Img } from "@/ui/image";
import { Icon } from "@/ui/primitives";
import { Highlight, Label, Paper, Ransom } from "@/ui/zine";

export async function generateStaticParams() {
  const people = await getPeople();
  return people.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/antiresume/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPerson(slug);
  if (!p) return { title: "Not found", robots: { index: false, follow: true } };
  const photo = imageUrl(p.photo);
  return pageMeta({
    title: `${p.name} | Anti-Resume`,
    description: p.shortBio || `${p.name}'s Anti-Resume: the rejections, regrets and lessons behind the resume.`,
    path: `/antiresume/${p.slug}`,
    type: "profile",
    image: photo ? { url: photo, alt: p.name } : null,
  });
}

export default async function PersonPage({ params }: PageProps<"/antiresume/[slug]">) {
  const { slug } = await params;
  const p = await getPerson(slug);
  if (!p) notFound();
  const links = [
    p.linkedin && { href: p.linkedin, label: "LinkedIn", icon: "linkedin" as const },
    p.website && { href: p.website, label: "Website", icon: "globe" as const },
    p.publicEmail && { href: `mailto:${p.publicEmail}`, label: "Email", icon: "mail" as const },
  ].filter((l) => !!l);

  return (
    <ViewTransition {...PAGE_MOTION}>
      <article className="shell page-in pt-6 md:pt-10">
        <Link
          href="/antiresume"
          transitionTypes={PAPER_OUT}
          className="press type inline-flex min-h-tap items-center gap-1.5 bg-paper-ink px-3 text-14 text-paper shadow-paper"
        >
          <Icon name="arrow-left" className="size-4" />
          Anti-Resume
        </Link>
        <header className="mt-8 grid items-end gap-8 md:grid-cols-12 md:gap-12">
          <div className="md:col-span-4">
            {/* The card picked up on /antiresume lands here (lib/transitions). */}
            <ViewTransition name={personSheet(p.slug)} share="sheet" default="none">
              {p.cutout ? (
                <Paper seed={`kraft:${p.slug}`} stock="kraft" tilt={2} torn={["top", "right", "bottom", "left"]} wrapClassName="w-56 md:w-full">
                  <span className="relative block aspect-4/5">
                    <Img src={p.cutout} alt={p.name} cutout fill sizes="(min-width: 768px) 360px, 224px" lcp />
                  </span>
                </Paper>
              ) : (
                <Paper seed={`photo:${p.slug}`} stock="white" pad="sm" tape="top" tilt={2.5} className="w-48 md:w-full">
                  <span className="relative block aspect-4/5 overflow-hidden">
                    <Img src={p.photo} alt={p.name} fallback={p.name} fill sizes="(min-width: 768px) 360px, 192px" lcp />
                  </span>
                </Paper>
              )}
            </ViewTransition>
          </div>
          <div className="flex flex-col items-start gap-5 md:col-span-8">
            <Ransom as="h1" text={p.name} size="lg" />
            <Label seed={`line:${p.slug}`}>{personLine(p)}</Label>
            {p.shortBio ? (
              <Paper seed={`bio:${p.slug}`} stock="white" pad="md" tilt={0.8} torn={["bottom"]} wrapClassName="max-w-reading">
                <p className="text-17 leading-170 text-paper-ink">{p.shortBio}</p>
              </Paper>
            ) : null}
            {links.length > 0 ? (
              <div className="flex flex-wrap gap-x-5">
                {links.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    {...(l.href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                    className="pen-link flex min-h-tap items-center gap-1.5 text-16 font-medium"
                  >
                    <Icon name={l.icon} className="size-4" />
                    {l.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </header>

        {p.sections.length > 0 ? (
          <div className="mt-16 columns-1 gap-8 md:columns-2 lg:columns-3">
            {p.sections.map((s) => (
              <Paper
                as="section"
                key={s.key}
                seed={`${p.slug}:${s.key}`}
                stock="lined"
                pad="lined"
                tilt={1.2}
                aria-labelledby={`s-${s.key}`}
                className="mb-8 break-inside-avoid"
              >
                <RejectStamp section={s.key} />
                <h2 id={`s-${s.key}`} className="mb-3 text-18 leading-140 font-semibold text-paper-ink">
                  <Highlight>{SECTIONS[s.key] ?? s.key}</Highlight>
                </h2>
                <ul className="flex list-disc flex-col gap-2 pl-5 text-15 leading-170 text-paper-ink marker:text-cover">
                  {s.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </Paper>
            ))}
          </div>
        ) : null}

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd({
              "@type": "ProfilePage",
              url: absolute(`/antiresume/${p.slug}`),
              dateModified: p.updatedAt,
              mainEntity: {
                "@type": "Person",
                name: p.name,
                description: clip(p.shortBio || "", 300),
                ...(imageUrl(p.photo) ? { image: imageUrl(p.photo) } : {}),
                ...(p.kind === "professor" ? { jobTitle: p.position, affiliation: "University of Pennsylvania" } : { alumniOf: "University of Pennsylvania" }),
                sameAs: [p.linkedin, p.website].filter(Boolean),
              },
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd(
              breadcrumbs([
                { name: "Anti-Resume", path: "/antiresume" },
                { name: p.name, path: `/antiresume/${p.slug}` },
              ]),
            ),
          }}
        />
      </article>
    </ViewTransition>
  );
}
