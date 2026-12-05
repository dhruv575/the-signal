import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { personLine } from "@/components/PersonCard";
import { getPeople, getPerson } from "@/lib/api";
import { imageUrl } from "@/lib/image";
import { absolute, breadcrumbs, clip, jsonLd, pageMeta } from "@/lib/seo";
import { SECTIONS } from "@/lib/types";
import { Img } from "@/ui/image";
import { Icon, buttonClass } from "@/ui/primitives";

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
    <article className="shell pt-6 md:pt-10">
      <Link href="/antiresume" className="-ml-2 inline-flex min-h-tap items-center gap-1.5 rounded-md px-2 text-15 text-muted hover:text-fg">
        <Icon name="arrow-left" className="size-4" />
        Anti-Resume
      </Link>
      <header className="mt-4 grid gap-6 md:grid-cols-12 md:gap-10">
        <div className="relative aspect-4/5 w-40 overflow-hidden rounded-lg outline -outline-offset-1 outline-image-outline md:col-span-4 md:w-full">
          <Img src={p.photo} alt={p.name} fallback={p.name} fill sizes="(min-width: 768px) 360px, 160px" lcp />
        </div>
        <div className="flex flex-col gap-4 md:col-span-8 md:pt-2">
          <div>
            <h1 className="text-32 leading-115 font-semibold tracking-n030 md:text-40">{p.name}</h1>
            <p className="mt-1 text-17 text-muted">{personLine(p)}</p>
          </div>
          {p.shortBio ? <p className="max-w-reading text-17 leading-170 text-muted-strong">{p.shortBio}</p> : null}
          {links.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  {...(l.href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                  className={buttonClass("secondary", "sm")}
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
        <div className="mt-14 columns-1 gap-10 md:columns-2 lg:columns-3">
          {p.sections.map((s) => (
            <section key={s.key} aria-labelledby={`s-${s.key}`} className="mb-10 break-inside-avoid">
              <h2 id={`s-${s.key}`} className="mb-3 border-b border-line pb-2 text-17 font-semibold tracking-n010">
                {SECTIONS[s.key] ?? s.key}
              </h2>
              <ul className="flex list-disc flex-col gap-2 pl-5 text-15 leading-160 text-muted-strong marker:text-line-strong">
                {s.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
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
  );
}
