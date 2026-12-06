import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AdminLoading } from "@/components/admin/AdminLoading";
import { AdminShell } from "@/components/admin/AdminShell";
import { SignInForm } from "@/components/admin/AuthForms";
import { getViewer } from "@/lib/admin";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <Suspense fallback={<AdminLoading label="Loading sign in" />}>
      <SignIn searchParams={searchParams} />
    </Suspense>
  );
}

async function SignIn({ searchParams }: Pick<PageProps<"/admin/login">, "searchParams">) {
  if (await getViewer()) redirect("/admin");
  const next = (await searchParams).next;
  return (
    <AdminShell>
      <div className="shell flex justify-center pt-12 pb-16 md:pt-20">
        <div className="w-full max-w-sm">
          <h1 className="text-28 leading-115 font-semibold tracking-n020">Sign in</h1>
          <p className="mt-2 mb-8 text-15 leading-150 text-muted">For members of The Signal: edit your profile and write articles.</p>
          <SignInForm next={typeof next === "string" ? next : "/admin"} />
          <div className="mt-8 flex flex-col gap-2 border-t border-line pt-6 text-14 leading-150 text-muted">
            <p>First time? Use your Penn email and the shared password from the co-directors.</p>
            <p>Forgot your password? A co-director can reset it.</p>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
