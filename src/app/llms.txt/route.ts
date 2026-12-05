import { getProjects } from "@/lib/api";
import { absolute } from "@/lib/seo";
import { SITE, isExternal } from "@/lib/site";

// seo S14: a plain-text map of the site for AI crawlers and agents.
export async function GET() {
  const projects = await getProjects();
  const lines = [
    `# ${SITE.name}`,
    "",
    `> ${SITE.description}`,
    "",
    "## Sections",
    `- [Projects](${absolute("/projects")}): every Signal project`,
    `- [Anti-Resume](${absolute("/antiresume")}): Penn students, alumni and professors on failure, one page per person`,
    `- [Confessions on Locust](${absolute("/confessions")}): anonymous confessions from Penn students`,
    `- [Penn Through My Eyes](${absolute("/throughmyeyes")}): disposable-camera photos passed between students`,
    `- [Articles](${absolute("/articles")}): essays by Penn students`,
    `- [About](${absolute("/about")}): who we are and the team`,
    "",
    "## Projects",
    ...projects.map((p) => `- [${p.title}](${isExternal(p.href) ? p.href : absolute(p.href)}): ${p.subtitle}`),
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
