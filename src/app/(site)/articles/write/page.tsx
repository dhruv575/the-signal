import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/PageHeader";
import { pageMeta } from "@/lib/seo";
import { buttonClass } from "@/ui/primitives";
import { Paper } from "@/ui/zine";

export const metadata: Metadata = pageMeta({
  title: "Write for The Signal",
  description: "How to submit an article to The Signal: write it in a Google Doc, include your photos, and send it to the team for editing and publishing.",
  path: "/articles/write",
});

const STEPS = [
  {
    title: "Write it in a Google Doc",
    body: "Use whatever formatting you like: headings, bold and italics, lists, quotes and links all carry over. Give it a clear title.",
  },
  {
    title: "Put your photos in the doc",
    body: "Drop images where they belong in the text, and mark the one you want at the top of the article. Use photos you took or have permission to share.",
  },
  {
    title: "Share it with us",
    body: "Share the doc (comment access is enough) and send us a message with your name as you'd like it to appear. We'll edit with you in the doc.",
  },
  {
    title: "We publish it",
    body: "Once it's ready, we convert it, host the images and publish it here. You'll get the link to share.",
  },
];

export default function WritePage() {
  return (
    <>
      <PageHeader title="Write for The Signal" intro="Have a story about Penn worth telling? Here's how to get it published." />
      <div className="shell">
        <Paper seed="write-steps" stock="lined" pad="notebook-margin" tape="corners" tilt={0} className="max-w-reading">
          <ol className="flex flex-col gap-rule">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span
                  aria-hidden
                  className="hand-bold flex size-rule shrink-0 items-center justify-center rounded-full border-2 border-cover text-22 text-cover"
                >
                  {i + 1}
                </span>
                <div>
                  <h2 className="text-18 leading-rule font-semibold tracking-n010">{s.title}</h2>
                  <p className="text-16 leading-rule text-muted-strong">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Paper>
        <div className="mt-10">
          <Link href="https://www.instagram.com/signal.penn/" target="_blank" rel="noopener noreferrer" className={buttonClass("primary")}>
            Message us on Instagram
          </Link>
        </div>
      </div>
    </>
  );
}
