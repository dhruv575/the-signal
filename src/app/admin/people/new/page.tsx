import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminLoading } from "@/components/admin/AdminLoading";
import { AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { ProfileForm } from "@/components/admin/ProfileForm";
import { adminRead, requireDirector } from "@/lib/admin";
import type { AdminProject } from "@/lib/types";

export const metadata: Metadata = { title: "Add a person" };

export default function NewPersonPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <NewPerson />
    </Suspense>
  );
}

async function NewPerson() {
  const v = await requireDirector();
  const projects = (await adminRead<{ items: AdminProject[] }>("/projects"))?.items ?? [];
  return (
    <AdminShell viewer={v}>
      <div className="shell-reading page-in pt-6 pb-16 md:pt-8">
        <AdminHeading
          title="Add a person"
          back={{ href: "/admin/people", label: "People" }}
          description="With a Penn email they get a login on the shared default password, and choose their own the first time they sign in."
        />
        <ProfileForm mode="new" member={null} projects={projects} />
      </div>
    </AdminShell>
  );
}
