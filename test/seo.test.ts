import { describe, expect, test } from "bun:test";

import { clip, jsonLd, pageMeta } from "../src/lib/seo";

describe("seo helpers", () => {
  test("clip keeps short text and cuts long text on a word with an ellipsis (S2)", () => {
    expect(clip("Short and sweet.")).toBe("Short and sweet.");
    const long = "word ".repeat(60);
    const out = clip(long, 160);
    expect(out.length).toBeLessThanOrEqual(160);
    expect(out.endsWith("…")).toBe(true);
    expect(out).not.toMatch(/\s…$/);
  });

  test("jsonLd escapes < so data can't close the script tag (S5)", () => {
    const s = jsonLd({ name: "</script><script>alert(1)</script>" });
    expect(s).not.toContain("</script>");
    expect(JSON.parse(s).name).toBe("</script><script>alert(1)</script>");
  });

  test("pageMeta: absolute canonical equals og:url; noindex pages have no canonical (S6, S9)", () => {
    const m = pageMeta({ title: "X", description: "A description long enough to be a real description of this page.", path: "/x" });
    expect(m.alternates?.canonical).toBe("https://www.thesign.al/x");
    expect((m.openGraph as { url: string }).url).toBe("https://www.thesign.al/x");
    const n = pageMeta({ title: "Y", description: "", path: "/y", noindex: true });
    expect(n.alternates).toBeUndefined();
    expect(n.robots).toEqual({ index: false, follow: true });
    expect(n.description?.length).toBeGreaterThan(50); // empty descriptions fall back to the site description
  });
});
