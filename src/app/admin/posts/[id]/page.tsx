import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AdminLoading } from "@/components/admin/AdminLoading";
import { AdminShell } from "@/components/admin/AdminShell";
import { PostEditor } from "@/components/admin/editor/PostEditor";
import { adminRead, requireViewer } from "@/lib/admin";
import { getMembers } from "@/lib/api";
import type { AdminPost } from "@/lib/types";

export const metadata: Metadata = { title: "Edit article" };

export default function EditPostPage({ params }: PageProps<"/admin/posts/[id]">) {
  return (
    <Suspense fallback={<AdminLoading label="Opening the editor" />}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: Pick<PageProps<"/admin/posts/[id]">, "params">) {
  const v = await requireViewer();
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const [post, members] = await Promise.all([adminRead<AdminPost>(`/posts/${id}`), getMembers()]);
  if (!post) notFound();
  return (
    <AdminShell viewer={v} nav={false}>
      <PostEditor post={post} members={members.map((m) => ({ slug: m.slug, name: m.name }))} canPublish={v.role === "director"} />
    </AdminShell>
  );
}
