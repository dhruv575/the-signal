import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/PageHeader";
import { getMembers } from "@/lib/api";
import { pageMeta } from "@/lib/seo";
import { Hand, Paper } from "@/ui/zine";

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

const NOTES = ["note-1", "note-2", "note-3", "note-4"] as const;

export default async function AboutPage() {
  const members = await getMembers();
  return (
    <>
      <PageHeader
        title="About The Signal"
        intro="A student-run organization dedicated to making the Penn experience better through creative projects, meaningful connections and honest conversations."
      />
      <section aria-label="Our story" className="shell">
        <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {STORY.map((s, i) => (
            <Paper as="li" key={s.title} seed={`story:${s.title}`} stock={NOTES[i % NOTES.length]!} pad="md" tilt={3} className="sm:aspect-square">
              <div className="flex flex-col gap-2">
                <Hand as="h2" size="lg" bold>
                  {s.title}
                </Hand>
                <p className="text-15 leading-160">{s.body}</p>
              </div>
            </Paper>
          ))}
        </ul>
      </section>
      <section aria-labelledby="team" className="shell mt-24">
        <Paper seed="about-team" stock="lined" pad="notebook-margin" tape="top" tilt={0} className="max-w-reading">
          <h2 id="team" className="type text-28 leading-rule">
            Who makes it
          </h2>
          <p className="mt-rule text-17 leading-rule text-paper-ink">
            <span className="num">{members.length}</span> students, past and present, across the College, Wharton, Engineering and Nursing.
          </p>
          <Link href="/team" className="pen-link block min-h-tap w-fit pt-rule text-16 leading-rule font-medium">
            Meet the team
          </Link>
        </Paper>
      </section>
    </>
  );
}
