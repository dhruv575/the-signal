import type { Metadata } from "next";
import Link from "next/link";

import { ProjectGrid } from "@/components/ProjectCard";
import { CoverStickers } from "@/components/Stickers";
import { getProjects } from "@/lib/api";
import { pageMeta } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { Hand, Paper, Ransom } from "@/ui/zine";

export const metadata: Metadata = {
  ...pageMeta({ title: `${SITE.name} | Penn`, description: SITE.description, path: "/" }),
  title: { absolute: `${SITE.name} | Penn` },
};

export default async function Home() {
  const projects = await getProjects();
  return (
    <>
      {/* The front cover: navy leather, the strap, the name cut from magazines, project stickers all over it. */}
      <section aria-labelledby="hero-title" className="-mt-2">
        <Paper seed="front-cover" stock="cover" tilt={0} torn={["bottom"]} className="overflow-hidden">
          <span aria-hidden className="cover-strap right-6 md:right-16" />
          <div data-desk-bounds className="shell page-in relative flex flex-col items-center pt-14 pb-16 text-center md:min-h-144 md:justify-center md:py-20">
            <Hand size="md" tone="yellow">
              a student collective at Penn
            </Hand>
            <Ransom as="h1" id="hero-title" text="Signal Society" size="hero" boil className="relative z-1 mt-4 max-w-3xl justify-center" />
            <Paper seed="tagline" stock="white" pad="sm" tilt={2} className="relative z-1 mt-8">
              <p className="type text-17 leading-130">We are the signal in the noise.</p>
            </Paper>
            <div className="mt-10 w-full md:mt-0">
              <CoverStickers projects={projects} />
            </div>
          </div>
        </Paper>
      </section>

      <section aria-labelledby="mission" className="shell mt-16 md:mt-24">
        <Paper seed="mission" stock="lined" pad="notebook-margin" tape="corners" tilt={0} className="max-w-reading">
          <h2 id="mission" className="type text-28 leading-rule text-balance">
            We make things that help Penn students live deliberately.
          </h2>
          <div className="mt-rule max-w-lg font-notebook text-20 leading-rule text-paper-ink">
            <p>The Signal is a collective of creators, designers, writers and everything in between.</p>
            <p>
              We interview people about their failures, collect anonymous confessions, hand out disposable cameras and write about what it actually feels like
              to be here.
            </p>
          </div>
          <Link href="/about" className="pen-link block min-h-tap w-fit pt-rule font-notebook text-16 leading-rule font-medium">
            About The Signal
          </Link>
        </Paper>
      </section>

      <section aria-labelledby="projects" className="shell mt-20 md:mt-28">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <Ransom as="h2" id="projects" text="Projects" size="md" />
          <Link href="/projects" className="pen-link flex min-h-tap items-center text-16 font-medium">
            All projects
          </Link>
        </div>
        <ProjectGrid projects={projects.slice(0, 6)} />
      </section>
    </>
  );
}
