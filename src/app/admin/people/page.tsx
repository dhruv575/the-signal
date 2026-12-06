import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AdminLoading } from "@/components/admin/AdminLoading";
import { AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { PeopleList } from "@/components/admin/PeopleList";
import { adminRead, requireDirector } from "@/lib/admin";
import type { AdminMember } from "@/lib/types";
import { buttonClass } from "@/ui/primitives";

export const metadata: Metadata = { title: "People" };

export default function PeoplePage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <People />
    </Suspense>
  );
}

async function People() {
  const v = await requireDirector();
  const people = (await adminRead<{ items: AdminMember[] }>("/members"))?.items ?? [];
  return (
    <AdminShell viewer={v}>
      <div className="shell page-in pt-8 pb-16 md:pt-10">
        <AdminHeading
          title="People"
          action={
            <Link href="/admin/people/new" className={buttonClass("primary", "sm")}>
              Add a person
            </Link>
          }
        />
        <PeopleList people={people} />
      </div>
    </AdminShell>
  );
}
