import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { AdminLoading } from "@/components/admin/AdminLoading";
import { AdminCard, AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { ProfileForm, ResetPasswordButton } from "@/components/admin/ProfileForm";
import { adminRead, requireDirector } from "@/lib/admin";
import type { AdminMember, AdminProject } from "@/lib/types";
import { FormMessage } from "@/ui/form";

export const metadata: Metadata = { title: "Edit person" };

export default function EditPersonPage({ params, searchParams }: PageProps<"/admin/people/[slug]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <EditPerson params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EditPerson({ params, searchParams }: Pick<PageProps<"/admin/people/[slug]">, "params" | "searchParams">) {
  const v = await requireDirector();
  const { slug } = await params;
  if (slug === v.memberSlug) redirect("/admin/profile");
  const [m, projects, { added }] = await Promise.all([
    adminRead<AdminMember>(`/members/${encodeURIComponent(slug)}`),
    adminRead<{ items: AdminProject[] }>("/projects"),
    searchParams,
  ]);
  if (!m) notFound();
  return (
    <AdminShell viewer={v}>
      <div className="shell-reading page-in pt-6 pb-16 md:pt-8">
        <AdminHeading title={m.name} back={{ href: "/admin/people", label: "People" }} />
        {added ? (
          <div className="mb-8">
            <FormMessage tone="done">
              Added. {m.pennEmail ? "They can sign in with their Penn email and the shared default password." : "Add a Penn email below to give them a login."}
            </FormMessage>
          </div>
        ) : null}
        <ProfileForm key={m.slug} mode="director" member={m} projects={projects?.items ?? []} />
        {m.pennEmail ? (
          <AdminCard
            title="Password"
            className="mt-10"
            description={
              m.claimed ? "Forgot it? Resetting sends them back to the shared default password and signs them out everywhere." : "They haven't signed in yet."
            }
          >
            {m.claimed ? <ResetPasswordButton slug={m.slug} name={m.name} /> : null}
          </AdminCard>
        ) : null}
      </div>
    </AdminShell>
  );
}
