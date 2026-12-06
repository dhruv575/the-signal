import type { Metadata } from "next";

import { MemberGrid } from "@/components/MemberGrid";
import { PageHeader } from "@/components/PageHeader";
import { getMembers } from "@/lib/api";
import { pageMeta } from "@/lib/seo";
import { Ransom } from "@/ui/zine";

export const metadata: Metadata = pageMeta({
  title: "Team",
  description: "The students who make The Signal: co-directors, project leads, members and alumni from across Penn.",
  path: "/team",
});

export default async function TeamPage() {
  const members = await getMembers();
  const leads = members.filter((m) => m.position && !["Member", "Alumni"].includes(m.position));
  const current = members.filter((m) => !leads.includes(m) && m.position !== "Alumni");
  // Most recent classes first: the people current members are likeliest to know.
  const alumni = members.filter((m) => m.position === "Alumni").sort((a, b) => (b.gradYear ?? 0) - (a.gradYear ?? 0) || a.name.localeCompare(b.name));
  const groups = [
    { id: "leads", title: "Running the show", people: leads },
    { id: "members", title: "Members", people: current },
    { id: "alumni", title: "Alumni", people: alumni },
  ].filter((g) => g.people.length > 0);

  return (
    <>
      <PageHeader
        title="From the humans,"
        intro={
          <>
            <span className="num">{members.length}</span> students, past and present, across the College, Wharton, Engineering and Nursing. These are the people
            who make The Signal.
          </>
        }
      />
      {groups.map((g) => (
        <section key={g.id} aria-labelledby={g.id} className="shell mb-20">
          <Ransom as="h2" id={g.id} text={g.title} size="md" palette={g.id === "alumni" ? "quiet" : "loud"} className="mb-10" />
          <MemberGrid members={g.people} />
        </section>
      ))}
    </>
  );
}
