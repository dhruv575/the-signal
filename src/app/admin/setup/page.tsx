import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AdminLoading } from "@/components/admin/AdminLoading";
import { AdminShell } from "@/components/admin/AdminShell";
import { SetupForm } from "@/components/admin/AuthForms";
import { getViewer } from "@/lib/admin";

export const metadata: Metadata = { title: "Set your password" };

export default function SetupPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Setup />
    </Suspense>
  );
}

async function Setup() {
  const v = await getViewer();
  if (!v) redirect("/admin/login");
  if (!v.mustReset) redirect("/admin");
  return (
    <AdminShell viewer={v} nav={false}>
      <div className="shell flex justify-center pt-12 pb-16 md:pt-20">
        <div className="w-full max-w-sm">
          <h1 className="text-28 leading-115 font-semibold tracking-n020">Welcome, {v.name.split(" ")[0]}</h1>
          <p className="mt-2 mb-8 text-15 leading-150 text-muted">
            Everyone starts with the same shared password, so choose your own first. Add a personal email too, so we can reach you after Penn.
          </p>
          <SetupForm pennEmail={v.pennEmail} />
        </div>
      </div>
    </AdminShell>
  );
}
