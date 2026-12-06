"use client";
// The Anti-Resume grid with class-year chips. All ~220 cards arrive with the page, so switching filters
// is local and instant (web-responsiveness R22); the choice lives in ?class= so it can be shared (D5).
import { useEffect, useSyncExternalStore, ViewTransition } from "react";

import { PAGE_MOTION } from "@/lib/transitions";
import type { PersonCard } from "@/lib/types";
import { FilterChips, type Chip } from "@/ui/chips";
import { EmptyAction } from "@/ui/feedback";

import { PersonGrid } from "./PersonCard";

const ALL = "all";
const PROFS = "professors";

export function chipsFor(people: PersonCard[]): Chip<string>[] {
  const years = [...new Set(people.filter((p) => p.kind !== "professor" && p.classYear).map((p) => p.classYear!))].sort((a, b) => b.localeCompare(a));
  const count = (f: (p: PersonCard) => boolean) => people.filter(f).length;
  return [
    { value: ALL, label: "Everyone", count: people.length },
    { value: PROFS, label: "Professors", count: count((p) => p.kind === "professor") },
    ...years.map((y) => ({ value: y, label: `Class of ${y}`, count: count((p) => p.kind !== "professor" && p.classYear === y) })),
  ];
}

export function filterPeople(people: PersonCard[], f: string): PersonCard[] {
  if (f === ALL) return people;
  if (f === PROFS) return people.filter((p) => p.kind === "professor");
  return people.filter((p) => p.kind !== "professor" && p.classYear === f);
}

// ?class= as an external store: the server (and prerender) sees "all"; the browser reads the real URL after
// hydration, and replaceState/popstate keep it in sync. No Suspense boundary, so the cards ship once.
const URL_CHANGE = "signal:urlchange";
function subscribe(cb: () => void) {
  window.addEventListener("popstate", cb);
  window.addEventListener(URL_CHANGE, cb);
  return () => {
    window.removeEventListener("popstate", cb);
    window.removeEventListener(URL_CHANGE, cb);
  };
}
const readClass = () => new URLSearchParams(window.location.search).get("class") ?? ALL;
const serverClass = () => ALL;

/**
 * Runs before hydration on a shared ?class= link: hides the other cards so the prerendered "everyone" grid
 * doesn't paint and then jump (web-responsiveness R22). PeopleBrowser removes the rule once React owns the filter.
 */
export const PRE_FILTER_SCRIPT = `(function(){var c=new URLSearchParams(location.search).get("class");if(!c||!/^[a-z0-9]+$/.test(c))return;var s=document.createElement("style");s.id="pre-filter";s.textContent='[data-filter]:not([data-filter="'+c+'"]){display:none}';document.head.appendChild(s)})()`;

export function PeopleBrowser({ people }: { people: PersonCard[] }) {
  useEffect(() => document.getElementById("pre-filter")?.remove(), []);
  const chips = chipsFor(people);
  const requested = useSyncExternalStore(subscribe, readClass, serverClass);
  const value = chips.some((c) => c.value === requested) ? requested : ALL;
  const shown = filterPeople(people, value);

  const choose = (v: string) => {
    const url = new URL(window.location.href);
    if (v === ALL) url.searchParams.delete("class");
    else url.searchParams.set("class", v);
    window.history.replaceState(window.history.state, "", url);
    window.dispatchEvent(new Event(URL_CHANGE));
  };

  return (
    <ViewTransition {...PAGE_MOTION}>
      <div className="flex flex-col gap-8">
        <FilterChips label="Filter by class" chips={chips} value={value} onChange={choose} />
        {shown.length > 0 ? <PersonGrid people={shown} /> : <EmptyAction title="No one here yet" body="Nobody from this group has shared an Anti-Resume." />}
      </div>
    </ViewTransition>
  );
}
