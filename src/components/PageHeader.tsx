import type { ReactNode } from "react";

/** The one h1 per page (react-design D16), with an optional intro and a trailing slot. */
export function PageHeader({ title, intro, children }: { title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <div className="shell pt-10 pb-8 md:pt-16 md:pb-10">
      <h1 className="text-32 leading-115 font-semibold tracking-n030 text-balance md:text-48">{title}</h1>
      {intro ? <div className="mt-4 max-w-reading text-17 leading-160 text-muted-strong md:text-18">{intro}</div> : null}
      {children ? <div className="mt-6">{children}</div> : null}
    </div>
  );
}
