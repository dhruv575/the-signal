import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AdminLoading } from "@/components/admin/AdminLoading";
import { AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { ConfessionQueue } from "@/components/admin/ConfessionQueue";
import { adminRead, requireDirector } from "@/lib/admin";
import type { Submission, SubmissionStatus } from "@/lib/types";
import { cx } from "@/ui/primitives";

export const metadata: Metadata = { title: "Confessions" };

const TABS: { status: SubmissionStatus; label: string }[] = [
  { status: "pending", label: "Waiting" },
  { status: "approved", label: "On the wall" },
  { status: "rejected", label: "Rejected" },
];

export default function ConfessionsAdminPage({ searchParams }: PageProps<"/admin/confessions">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Confessions searchParams={searchParams} />
    </Suspense>
  );
}

async function Confessions({ searchParams }: Pick<PageProps<"/admin/confessions">, "searchParams">) {
  const v = await requireDirector();
  const asked = (await searchParams).status;
  const status: SubmissionStatus = asked === "approved" || asked === "rejected" ? asked : "pending";
  const data = await adminRead<{ items: Submission[]; counts: Record<SubmissionStatus, number> }>(`/confessions?status=${status}`);
  const counts = data?.counts ?? { pending: 0, approved: 0, rejected: 0 };
  return (
    <AdminShell viewer={v}>
      <div className="shell-reading page-in pt-8 pb-16 md:pt-10">
        <AdminHeading
          title="Confessions"
          description="Sent anonymously from the Confessions page. Nothing goes on the wall until one of you approves it. Emails, phone numbers, links and @handles are refused automatically; the rest is flagged for a closer read when it has strong language, what looks like someone's name, or all caps."
        />
        <nav aria-label="Confession status" className="mb-6 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <Link
              key={t.status}
              href={t.status === "pending" ? "/admin/confessions" : `/admin/confessions?status=${t.status}`}
              aria-current={t.status === status ? "page" : undefined}
              className={cx(
                "press inline-flex min-h-tap items-center gap-1.5 rounded-full border px-3.5 text-14 font-medium transition-ink md:min-h-9",
                t.status === status ? "border-fg bg-fg text-bg" : "border-line-strong text-fg hover:bg-surface",
              )}
            >
              {t.label}
              <span className="num text-12 opacity-75">{counts[t.status]}</span>
            </Link>
          ))}
        </nav>
        <ConfessionQueue key={status} status={status} items={data?.items ?? []} />
      </div>
    </AdminShell>
  );
}
