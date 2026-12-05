#!/usr/bin/env bun
/**
 * Keeps skills, lint and agent docs in step (run by `bun run check`):
 *  - every .agents/skills/<name>/SKILL.md has frontmatter `name: <name>` and a description;
 *  - every rule id a lint message cites ("mobile-web M5") appears in that skill's SKILL.md;
 *  - AGENTS.md's skills table lists every skill.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const SKILLS = join(ROOT, ".agents", "skills");
const errors: string[] = [];

const skills = new Map<string, string>();
for (const name of readdirSync(SKILLS)) {
  const text = readFileSync(join(SKILLS, name, "SKILL.md"), "utf8");
  skills.set(name, text);
  const fm = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? "";
  if (!new RegExp(`^name: ${name}$`, "m").test(fm)) errors.push(`${name}/SKILL.md: frontmatter name must be "${name}"`);
  if (!/^description: .{40,}/m.test(fm)) errors.push(`${name}/SKILL.md: frontmatter needs a description (when to load it)`);
}

const lintDir = join(ROOT, "lint", "app-plugin");
for (const f of readdirSync(lintDir).filter((f) => f.startsWith("rules-"))) {
  const src = readFileSync(join(lintDir, f), "utf8");
  for (const m of src.matchAll(/"(ui|react-design|web-responsiveness|mobile-web|seo|optimizing-queries|nextjs)",\s*"([^"]+)"/g)) {
    const [, skill, cite] = m as unknown as [string, string, string];
    // "R11 / ui U22" -> R11 in this skill, U22 in ui
    let current = skill;
    for (const part of cite.split("/").map((s) => s.trim())) {
      const words = part.split(/\s+/);
      if (skills.has(words[0]!)) current = words.shift()!;
      for (const id of words.filter((w) => /^[A-Z]\d+$/.test(w))) {
        if (!new RegExp(String.raw`\b${id}\b`).test(skills.get(current) ?? ""))
          errors.push(`${f}: cites "${current} ${id}" but .agents/skills/${current}/SKILL.md has no ${id}`);
      }
    }
  }
}

const agents = readFileSync(join(ROOT, "AGENTS.md"), "utf8");
for (const name of skills.keys()) if (!agents.includes(`\`${name}\``)) errors.push(`AGENTS.md: skills table is missing \`${name}\``);

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`skills ok: ${[...skills.keys()].join(", ")}`);
