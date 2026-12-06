"use client";
// Directors' directory: search by name or email, filter by group or login state, each row opens the editor.
import Link from "next/link";
import { useState } from "react";

import { ADMIN_LIST, ADMIN_ROW } from "@/components/admin/AdminShell";
import type { AdminMember } from "@/lib/types";
import { FilterChips, type Chip } from "@/ui/chips";
import { TextInput } from "@/ui/form";
import { Img } from "@/ui/image";
import { Icon, Sep } from "@/ui/primitives";

type Filter = "all" | "members" | "alumni" | "waiting" | "no-login";

const TESTS: Record<Filter, (m: AdminMember) => boolean> = {
  all: () => true,
  members: (m) => m.position !== "Alumni",
  alumni: (m) => m.position === "Alumni",
  waiting: (m) => m.pennEmail !== null && !m.claimed,
  "no-login": (m) => m.pennEmail === null,
};
const LABELS: Record<Filter, string> = { all: "Everyone", members: "Members", alumni: "Alumni", waiting: "Hasn't signed in", "no-login": "No login" };

function loginState(m: AdminMember): string {
  if (!m.pennEmail) return "No login";
  if (!m.claimed) return "Hasn't signed in";
  return m.role === "director" ? "Director" : "Signed in";
}

export function PeopleList({ people }: { people: AdminMember[] }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const query = q.trim().toLowerCase();
  const matches = (m: AdminMember) => !query || m.name.toLowerCase().includes(query) || (m.pennEmail ?? "").includes(query);
  const chips: Chip<Filter>[] = (Object.keys(TESTS) as Filter[]).map((f) => ({
    value: f,
    label: LABELS[f],
    count: people.filter((m) => TESTS[f](m) && matches(m)).length,
  }));
  const shown = people.filter((m) => TESTS[filter](m) && matches(m));
  return (
    <div className="flex flex-col gap-4">
      <div className="max-w-md">
        <label htmlFor="people-search" className="sr-only">
          Search people
        </label>
        <TextInput
          id="people-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name or email"
          enterKeyHint="search"
        />
      </div>
      <FilterChips label="Show" chips={chips} value={filter} onChange={setFilter} look="plain" />
      <p className="text-14 text-muted" aria-live="polite">
        <span className="num">{shown.length}</span> {shown.length === 1 ? "person" : "people"}
      </p>
      <ul className={ADMIN_LIST}>
        {shown.map((m) => (
          <li key={m.slug}>
            <Link href={`/admin/people/${m.slug}`} className={ADMIN_ROW}>
              <span className="relative size-9 shrink-0 overflow-hidden rounded-full">
                <Img src={m.photo} alt="" fallback={m.name} fill sizes="36px" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-15 font-medium">{m.name}</span>
                <span className="flex flex-wrap text-13 text-muted">
                  <span>{m.position ?? "Member"}</span>
                  {m.gradYear ? (
                    <>
                      <Sep />
                      <span className="num">{m.gradYear}</span>
                    </>
                  ) : null}
                  <Sep />
                  <span>{loginState(m)}</span>
                </span>
              </span>
              <Icon name="chevron" className="size-4 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
