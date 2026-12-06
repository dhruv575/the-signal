// The static shell an admin page shows while the session is read (the session can't be prerendered).
import { LoadingRegion, SkeletonBlock } from "@/ui/feedback";

import { AdminShell } from "./AdminShell";

export function AdminLoading({ label = "Loading" }: { label?: string }) {
  return (
    <AdminShell>
      <div className="shell pt-10">
        <LoadingRegion label={label}>
          <SkeletonBlock className="h-9 w-56" />
          <SkeletonBlock className="mt-8 h-64 w-full max-w-reading" />
        </LoadingRegion>
      </div>
    </AdminShell>
  );
}
