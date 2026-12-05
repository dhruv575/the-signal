import type { Metadata } from "next";
import Link from "next/link";

import { Collage } from "@/components/Collage";
import { ProjectGrid } from "@/components/ProjectCard";
import { CoverStickers } from "@/components/Stickers";
import { getProjects } from "@/lib/api";
import { arrange, getCutouts } from "@/lib/cutouts";
import { pageMeta } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { Hand, Paper, Ransom } from "@/ui/zine";

export const metadata: Metadata = {
  ...pageMeta({ title: `${SITE.name} | Penn`, description: SITE.description, path: "/" }),
  title: { absolute: `${SITE.name} | Penn` },
};

export default async function Home() {
  const [projects, cutouts] = await Promise.all([getProjects(), getCutouts()]);
  const humans = arrange(cutouts, "home").slice(0, 18);
  return (
    <>
      {/* The front cover: red leather, the strap, the name cut from magazines, project stickers all over it. */}
      <section aria-labelledby="hero-title" className="-mt-2">
        <Paper seed="front-cover" stock="cover" tilt={0} torn={["bottom"]} className="overflow-hidden">
          <span aria-hidden className="cover-strap right-6 md:right-16" />
          <div className="shell page-in relative flex flex-col items-center pt-14 pb-16 text-center md:min-h-144 md:justify-center md:py-20">
            <Hand size="md" tone="cover">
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
        <Paper seed="mission" stock="lined" pad="lined" tape="corners" tilt={1} cutIn className="max-w-reading">
          <Hand as="h2" id="mission" size="xl" tone="ink">
            We make things that help Penn students live deliberately.
          </Hand>
          <p className="mt-5 max-w-reading text-17 leading-170 text-paper-ink">
            The Signal is a collective of creators, designers, writers and everything in between. We interview people about their failures, collect anonymous
            confessions, hand out disposable cameras and write about what it actually feels like to be here.
          </p>
          <Link href="/about" className="pen-link mt-4 flex min-h-tap w-fit items-center text-16 font-medium">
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

      {humans.length > 0 ? (
        <section aria-labelledby="humans" className="mt-24 md:mt-32">
          <Paper seed="humans" stock="kraft" tilt={0} pad="band" torn={["top", "bottom"]}>
            <div className="shell flex flex-wrap items-end justify-between gap-4">
              <Ransom as="h2" id="humans" text="From the humans," size="md" palette="quiet" />
              <Link href="/team" className="press type flex min-h-tap items-center bg-paper-ink px-3 text-15 text-paper shadow-paper">
                Meet the team
              </Link>
            </div>
            <Collage people={humans} phoneMax={6} names={false} className="mt-10" />
          </Paper>
        </section>
      ) : null}
    </>
  );
}
