import type { Metadata } from "next";

import { ConfessionWall } from "@/components/ConfessionWall";
import { PageHeader } from "@/components/PageHeader";
import { getConfessions } from "@/lib/api";
import { SITE_IMAGES } from "@/lib/image";
import { pageMeta } from "@/lib/seo";
import { Hand, Paper, Ransom } from "@/ui/zine";

const NOTES = ["note-1", "note-2", "note-3", "note-4"] as const;
import { Img } from "@/ui/image";

export const metadata: Metadata = pageMeta({
  title: "Confessions on Locust",
  description:
    "Anonymous confessions from Penn students, collected on sticky notes at the LOVE statue and in chalk circles on Locust Walk: a reminder to slow down and reflect.",
  path: "/confessions",
});

export default async function ConfessionsPage() {
  const confessions = await getConfessions();
  return (
    <>
      <PageHeader
        title="Confessions on Locust"
        intro="A series of exhibits and videos that ask the Penn community to slow down and reflect. Look out for our chalk circles and LOVE statue exhibits. Tap a note to read one."
      />
      <div className="shell">
        <ConfessionWall confessions={confessions} />
      </div>
      <section aria-labelledby="exhibits" className="shell mt-20">
        <Ransom as="h2" id="exhibits" text="From the exhibits" size="md" className="mb-10" />
        <div className="grid gap-10 sm:grid-cols-2">
          {[SITE_IMAGES.confessions1, SITE_IMAGES.confessions2].map((src, i) => (
            <Paper key={src} seed={`exhibit:${src}`} stock="white" pad="sm" tape="corners" tilt={2.5} cutIn>
              <span className="relative block aspect-4/3 overflow-hidden">
                <Img src={src} alt={`Confessions on Locust exhibit, photo ${i + 1}`} fill sizes="(min-width: 640px) 50vw, 100vw" />
              </span>
            </Paper>
          ))}
        </div>
      </section>
      <section aria-labelledby="all-confessions" className="shell mt-24">
        <Ransom as="h2" id="all-confessions" text="Every confession" size="md" />
        <p className="mt-4 mb-10 text-15 text-muted">
          <span className="num">{confessions.length}</span> notes, anonymous and unedited.
        </p>
        <ul className="columns-2 gap-5 md:columns-3 lg:columns-4">
          {confessions.map((c, i) => (
            <Paper as="li" key={c.id} seed={`note:${c.id}`} stock={NOTES[i % NOTES.length]!} pad="sm" tilt={3} cutIn className="mb-5 break-inside-avoid">
              <Hand size="md">{c.body}</Hand>
            </Paper>
          ))}
        </ul>
      </section>
    </>
  );
}
