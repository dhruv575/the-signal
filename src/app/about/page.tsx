import type { Metadata } from "next";

import { MemberGrid } from "@/components/MemberGrid";
import { PageHeader } from "@/components/PageHeader";
import { getMembers } from "@/lib/api";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "About",
  description:
    "The Signal is a student-run organization at Penn, started in 2017, that makes creative projects, meaningful connections and honest conversations about the Penn experience.",
  path: "/about",
});

const STORY = [
  {
    title: "History",
    body: "The Signal began in 2017 as a publication that encouraged Penn students to explore unconventional career paths and creative passions.",
  },
  { title: "Mission", body: "We provide resources to help students discover their passions and live deliberately at Penn, in their careers, and beyond." },
  {
    title: "Impact",
    body: "We have interviewed hundreds of Penn students, documented thousands of successes and failures, and reached hundreds of thousands of viewers.",
  },
  {
    title: "Today",
    body: "We are a collective of creators, designers, writers and everything in between, working to make the undergraduate experience better for every student.",
  },
];

export default async function AboutPage() {
  const members = await getMembers();
  return (
    <>
      <PageHeader
        title="About The Signal"
        intro="A student-run organization dedicated to making the Penn experience better through creative projects, meaningful connections and honest conversations."
      />
      <section aria-label="Our story" className="shell">
        <dl className="grid gap-x-10 gap-y-8 border-t border-line pt-8 sm:grid-cols-2 lg:grid-cols-4">
          {STORY.map((s) => (
            <div key={s.title} className="flex flex-col gap-2">
              <dt className="text-17 font-semibold tracking-n010">{s.title}</dt>
              <dd className="text-15 leading-160 text-muted-strong">{s.body}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section aria-labelledby="team" className="shell mt-20">
        <h2 id="team" className="mb-2 text-28 font-semibold tracking-n020">
          The team
        </h2>
        <p className="mb-8 text-15 text-muted">
          <span className="num">{members.length}</span> students, past and present, across the College, Wharton, Engineering and Nursing.
        </p>
        <MemberGrid members={members} />
      </section>
    </>
  );
}
