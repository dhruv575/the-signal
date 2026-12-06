import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminLoading } from "@/components/admin/AdminLoading";
import { AdminCard, AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { PasswordForm, ProfileForm } from "@/components/admin/ProfileForm";
import { adminRead, requireViewer } from "@/lib/admin";
import type { AdminMember, AdminProject } from "@/lib/types";

export const metadata: Metadata = { title: "Your profile" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  const v = await requireViewer();
  const [me, projects] = await Promise.all([
    adminRead<AdminMember>(`/members/${encodeURIComponent(v.memberSlug)}`),
    adminRead<{ items: AdminProject[] }>("/projects"),
  ]);
  if (!me) throw new Error("Your profile is missing.");
  return (
    <AdminShell viewer={v}>
      <div className="shell-reading page-in pt-8 pb-16 md:pt-10">
        <AdminHeading title="Your profile" description="What shows on your card on the team page." />
        <ProfileForm mode="self" member={me} projects={projects?.items ?? []} />
        <AdminCard title="Password" className="mt-10">
          <PasswordForm pennEmail={v.pennEmail} />
        </AdminCard>
      </div>
    </AdminShell>
  );
}
