import type { Metadata } from "next";
import type { ReactNode } from "react";

// Signed-in pages for members: never indexed, never in the sitemap (robots.ts disallows /admin).
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin | The Signal" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
