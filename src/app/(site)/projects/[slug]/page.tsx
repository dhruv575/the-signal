import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { MemberGrid } from "@/components/MemberGrid";
import { PageHeader } from "@/components/PageHeader";
import { ProjectInstagram, ProjectPhotos, ProjectVideos } from "@/components/ProjectMedia";
import { getMembers, getProjectPage, getProjects } from "@/lib/api";
import { imageUrl } from "@/lib/image";
import { breadcrumbs, jsonLd, pageMeta } from "@/lib/seo";
import { PAPER_OUT } from "@/lib/transitions";
import { type ProjectMedia, projectPath } from "@/lib/types";
import { Icon } from "@/ui/primitives";
import { Hand, Label, Ransom } from "@/ui/zine";

// A project's own page (any project whose link is /projects/<slug>): what it is, when it ran, its videos, photos
// and Instagram posts, and who made it. The bigger projects keep their bespoke pages (/antiresume, /confessions...).

export async function generateStaticParams() {
  const projects = await getProjects();
  const slugs = projects.filter((p) => p.href === projectPath(p.slug)).map((p) => ({ slug: p.slug }));
  // Cache Components needs at least one param to prerender; an unknown slug renders on demand and 404s.
  return slugs.length > 0 ? slugs : [{ slug: "_" }];
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProjectPage(slug);
  if (!p) return { title: "Not found", robots: { index: false, follow: true } };
  const photo = p.media.find((m) => m.kind === "photo");
  const cover = imageUrl(p.cover ?? (photo?.kind === "photo" ? photo.src : null));
  return pageMeta({
    title: p.title,
    description: p.description || p.subtitle || `${p.title}, a project by The Signal at Penn.`,
    path: p.href,
    image: cover ? { url: cover, alt: p.title } : null,
  });
}

const of = <K extends ProjectMedia["kind"]>(media: ProjectMedia[], ...kinds: K[]) =>
  media.filter((m): m is Extract<ProjectMedia, { kind: K }> => (kinds as string[]).includes(m.kind));

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const [p, members] = await Promise.all([getProjectPage(slug), getMembers()]);
  if (!p) notFound();
  const videos = of(p.media, "youtube", "video");
  const photos = of(p.media, "photo");
  const posts = of(p.media, "instagram");
  const team = members.filter((m) => m.projects.some((b) => b.slug === p.slug));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(
            breadcrumbs([
              { name: "Projects", path: "/projects" },
              { name: p.title, path: p.href },
            ]),
          ),
        }}
      />
      <div className="shell pt-6 md:pt-10">
        <Link
          href="/projects"
          transitionTypes={PAPER_OUT}
          className="press type inline-flex min-h-tap items-center gap-1.5 bg-paper-ink px-3 text-14 text-paper shadow-paper"
        >
          <Icon name="arrow-left" className="size-4" />
          Projects
        </Link>
      </div>
      <PageHeader title={p.title} intro={p.description || undefined}>
        {p.period || p.subtitle ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {p.period ? <Label seed={`period:${p.slug}`}>{p.period}</Label> : null}
            {p.subtitle ? <Hand size="lg">{p.subtitle}</Hand> : null}
          </div>
        ) : null}
      </PageHeader>

      <div className="shell flex flex-col gap-20 pb-20">
        {videos.length > 0 ? (
          <section aria-labelledby="watch" className="max-w-content">
            <Ransom as="h2" id="watch" text={videos.length > 1 ? "Watch them" : "Watch it"} size="md" className="mb-8" />
            <ProjectVideos items={videos} seed={p.slug} />
          </section>
        ) : null}
        {photos.length > 0 ? (
          <section aria-labelledby="photos">
            <Ransom as="h2" id="photos" text="Photos" size="md" className="mb-8" />
            <ProjectPhotos items={photos} seed={p.slug} />
          </section>
        ) : null}
        {posts.length > 0 ? (
          <section aria-labelledby="instagram">
            <Ransom as="h2" id="instagram" text="On Instagram" size="md" className="mb-8" />
            <ProjectInstagram items={posts} seed={p.slug} />
          </section>
        ) : null}
        {team.length > 0 ? (
          <section aria-labelledby="made-by">
            <Ransom as="h2" id="made-by" text="Made by" size="md" className="mb-8" />
            <MemberGrid members={team} />
          </section>
        ) : null}
      </div>
    </>
  );
}
