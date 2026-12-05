// The one h1 per page (react-design D16): a title cut from scraps on a torn sheet, with an optional typed intro
// and a trailing slot. The plain title text is what screen readers and search engines get.
import type { ReactNode } from "react";

import { Paper, Ransom } from "@/ui/zine";

export function PageHeader({ title, intro, children }: { title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <div className="shell page-in pt-10 pb-10 md:pt-14 md:pb-12">
      <Ransom as="h1" text={title} size="lg" className="max-w-content" />
      {intro ? (
        <Paper seed={`intro:${title}`} stock="white" pad="md" tilt={0.8} torn={["bottom"]} wrapClassName="mt-6 max-w-reading">
          <div className="text-17 leading-160 text-paper-ink md:text-18">{intro}</div>
        </Paper>
      ) : null}
      {children ? <div className="mt-6">{children}</div> : null}
    </div>
  );
}
