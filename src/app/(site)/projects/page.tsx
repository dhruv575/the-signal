import type { Metadata } from "next";

import { PageHeader } from "@/components/PageHeader";
import { ProjectGrid } from "@/components/ProjectCard";
import { getProjects } from "@/lib/api";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Projects",
  description:
    "Every Signal project: the Anti-Resume, Confessions on Locust, Penn Through My Eyes, Dear Penn Freshmen, Humans of Penn, PennBTI, Squirrels without Morality and our videos.",
  path: "/projects",
});

export default async function ProjectsPage() {
  const projects = await getProjects();
  return (
    <>
      <PageHeader title="Projects" intro="Exhibits, videos, games and archives about the parts of Penn that don't make it onto a resume." />
      <div className="shell">
        <ProjectGrid projects={projects} showDescription lcpFirst />
      </div>
    </>
  );
}
