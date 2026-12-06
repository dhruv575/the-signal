import type { Metadata } from "next";

import { PageHeader } from "@/components/PageHeader";
import { PeopleBrowser, PRE_FILTER_SCRIPT } from "@/components/PeopleBrowser";
import { getPeople } from "@/lib/api";
import { breadcrumbs, jsonLd, pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Anti-Resume",
  description:
    "Penn students, alumni and professors on the rejections, regrets and everyday Ls that never make it onto a resume, and what they learned from them.",
  path: "/antiresume",
});

export default async function AntiResumePage() {
  const people = await getPeople();
  return (
    <>
      <PageHeader
        title="Anti-Resume"
        intro={
          <p>
            The rejections, regrets and everyday Ls that never make it onto a resume, shared by {people.length} people at Penn. We are more than our GPA, our
            internships or our jobs.
          </p>
        }
      />
      <div className="shell">
        {/* oxlint-disable-next-line react/no-danger -- static inline script, no user data */}
        <script dangerouslySetInnerHTML={{ __html: PRE_FILTER_SCRIPT }} />
        <PeopleBrowser people={people} />
      </div>
      <section aria-labelledby="about-antiresume" className="shell-reading mt-20 flex flex-col gap-4 text-17 leading-170 text-muted-strong">
        <h2 id="about-antiresume" className="text-24 font-semibold tracking-n020 text-fg">
          About the project
        </h2>
        <p>
          The Anti-Resume shines a light on the stories of failure and success at Penn that don&apos;t usually find their way onto a traditional resume. By
          focusing on the struggles, setbacks and hard-earned victories, we want to look past the metrics that so often define success.
        </p>
        <blockquote className="border-l-2 border-accent pl-5 text-20 leading-150 font-medium text-fg">
          Everyone has faced some form of failure, and these stories deserve to be told.
        </blockquote>
        <p>
          Our identities are more complex than our accomplishments, shaped by the challenges we face and overcome along the way. We collect anti-resumes from
          Penn alumni, students and professors, showing the moments of disappointment, rejection and failure that usually stay hidden, so that talking about
          failure becomes normal: an essential part of growing and learning.
        </p>
        <p>
          We hope these stories make it a little easier to reflect on your own setbacks, and to see them not just as inevitable but as stepping stones. Embrace
          your full story, not just the highlights.
        </p>
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(
            breadcrumbs([
              { name: "Projects", path: "/projects" },
              { name: "Anti-Resume", path: "/antiresume" },
            ]),
          ),
        }}
      />
    </>
  );
}
