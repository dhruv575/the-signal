import type { Metadata } from "next";
import Link from "next/link";

import { ProjectGrid } from "@/components/ProjectCard";
import { SignalHero } from "@/components/SignalHero";
import { getProjects } from "@/lib/api";
import { pageMeta } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { buttonClass } from "@/ui/primitives";

export const metadata: Metadata = {
  ...pageMeta({ title: `${SITE.name} | Penn`, description: SITE.description, path: "/" }),
  title: { absolute: `${SITE.name} | Penn` },
};

export default async function Home() {
  const projects = await getProjects();
  return (
    <>
      <SignalHero />
      <section aria-labelledby="mission" className="shell grid gap-6 py-16 md:grid-cols-5 md:py-24">
        <h2 id="mission" className="text-24 leading-130 font-semibold tracking-n020 text-balance md:col-span-3 md:text-32">
          We are a collective of creators, designers, writers and everything in between, working to make the undergraduate experience better for every student.
        </h2>
        <div className="flex flex-col items-start gap-5 md:col-span-2 md:pt-2">
          <p className="text-17 leading-160 text-muted-strong">
            We make resources that help students discover their passions and live deliberately: at Penn, in their careers, and beyond.
          </p>
          <Link href="/about" className={buttonClass("secondary")}>
            About The Signal
          </Link>
        </div>
      </section>
      <section aria-labelledby="projects" className="shell">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 id="projects" className="text-28 font-semibold tracking-n020">
            Projects
          </h2>
          <Link href="/projects" className="flex min-h-tap items-center text-15 font-medium text-accent hover:underline">
            All projects
          </Link>
        </div>
        <ProjectGrid projects={projects.slice(0, 6)} />
      </section>
    </>
  );
}
