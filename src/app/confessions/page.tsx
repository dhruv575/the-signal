import type { Metadata } from "next";

import { ConfessionWall } from "@/components/ConfessionWall";
import { PageHeader } from "@/components/PageHeader";
import { getConfessions } from "@/lib/api";
import { SITE_IMAGES } from "@/lib/image";
import { pageMeta } from "@/lib/seo";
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
        <h2 id="exhibits" className="mb-6 text-28 font-semibold tracking-n020">
          From the exhibits
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {[SITE_IMAGES.confessions1, SITE_IMAGES.confessions2].map((src, i) => (
            <div key={src} className="relative aspect-4/3 overflow-hidden rounded-lg">
              <Img src={src} alt={`Confessions on Locust exhibit, photo ${i + 1}`} fill sizes="(min-width: 640px) 50vw, 100vw" />
            </div>
          ))}
        </div>
      </section>
      <section aria-labelledby="all-confessions" className="shell-reading mt-20">
        <h2 id="all-confessions" className="mb-2 text-28 font-semibold tracking-n020">
          Every confession
        </h2>
        <p className="mb-6 text-15 text-muted">
          <span className="num">{confessions.length}</span> notes, anonymous and unedited.
        </p>
        <ul className="divide-y divide-line border-y border-line">
          {confessions.map((c) => (
            <li key={c.id} className="py-3 text-17 leading-150">
              {c.body}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
