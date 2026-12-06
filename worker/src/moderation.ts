// First-pass checks on a confession sent from the site, before a co-director reads it.
//   refuse: anything that would make it not anonymous or turn it into spam (emails, phone numbers, links, @handles).
//   flag:   things a reviewer should look at closely (profanity and slurs via the `obscenity` English dataset,
//           what look like full names, shouting). Flags never publish or reject anything by themselves.
import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from "obscenity";

import { CONFESSION_LIMITS } from "../../src/lib/types";

const matcher = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });

const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const PHONE = /(?:\+?\d[\s().-]*){7,}/;
const LINK = /\bhttps?:\/\/|\bwww\.|\b[\w-]+\.(?:com|net|org|edu|io|co|me|ly|gg|app|xyz)\b/i;
const HANDLE = /(?:^|\s)@[\w.]{2,}/;
// Two or more capitalised words in a row, not at the start of a sentence: "ran into John Smith at Huntsman".
const FULL_NAME = /(?<![.!?]\s|^)\b[A-Z][a-z]+\s+[A-Z][a-z]+\b/;

export type Verdict = { ok: true; body: string; flags: string[] } | { ok: false; message: string };

/** Tidy the text, refuse what can't go on the wall, and flag what needs a careful read. */
export function screenConfession(raw: unknown): Verdict {
  if (typeof raw !== "string") return { ok: false, message: "Write something first." };
  // Line breaks and tabs become spaces; any other control characters people paste in are dropped.
  const body = raw
    .replace(/\s+/g, " ")
    .replace(/\p{Cc}/gu, "")
    .trim();
  if (body.length < CONFESSION_LIMITS.min) return { ok: false, message: "Write a little more than that." };
  if (body.length > CONFESSION_LIMITS.max) return { ok: false, message: `Keep it under ${CONFESSION_LIMITS.max} characters.` };
  if (EMAIL.test(body) || PHONE.test(body) || HANDLE.test(body))
    return { ok: false, message: "Keep it anonymous: no emails, phone numbers or @handles (yours or anyone else's)." };
  if (LINK.test(body)) return { ok: false, message: "Links can't go on the wall. Just the words, please." };

  const flags: string[] = [];
  if (matcher.hasMatch(body)) flags.push("language");
  if (FULL_NAME.test(body)) flags.push("names someone?");
  const letters = body.replace(/[^a-z]/gi, "");
  if (letters.length >= 12 && letters === letters.toUpperCase()) flags.push("all caps");
  return { ok: true, body, flags };
}
