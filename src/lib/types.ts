// API shapes shared by the Worker (worker/src) and the Next app. Change these first.

/** An R2 key ("photos/roll-1/01.jpg") or an absolute legacy URL. Resolve with imageUrl() in lib/api.ts. */
export type ImageRef = string;

export type PersonKind = "student" | "alumni" | "professor";

/** One card in the Anti-Resume grid. */
export interface PersonCard {
  slug: string;
  name: string;
  kind: PersonKind;
  classYear: string | null;
  department: string | null;
  position: string | null;
  photo: ImageRef | null;
  /** The photo with its background removed (WebP with alpha), for collages. */
  cutout: ImageRef | null;
}

export interface PersonSection {
  key: SectionKey;
  items: string[];
}

export interface Person extends PersonCard {
  shortBio: string;
  linkedin: string | null;
  website: string | null;
  publicEmail: string | null;
  sections: PersonSection[];
  updatedAt: string;
}

/** Anti-Resume prompts, in display order, with the label readers see. */
export const SECTIONS = {
  companiesRejectedFrom: "Rejected from",
  clubsRejectedFrom: "Clubs that rejected me",
  regrets: "Regrets",
  everydayLs: "Everyday Ls",
  endOfTheWorld: "Felt like the end of the world",
  obstacles: "Obstacles",
  thingsIsworeIdFinish: "Things I swore I'd finish",
  advice: "Advice",
  thingsLearnt: "Things I learned",
  freshmanSelf: "To my freshman self",
  leapsOfFaith: "Leaps of faith",
  comfortZone: "Outside my comfort zone",
  unexpectedTwists: "Unexpected twists",
  lifeEvents: "Life events",
  thingsProudOf: "Proud of",
  memoriesImade: "Memories made",
  unconventionalSkills: "Unconventional skills",
  quirks: "Quirks",
  hobbies: "Hobbies",
  selfCare: "Self care",
  booksForFun: "Books for fun",
  coursesTaught: "Courses taught",
  studentsKnow: "What I want students to know",
  thingsIwouldDoInstead: "What I'd do instead",
  other: "Other",
} as const;
export type SectionKey = keyof typeof SECTIONS;

/** A current member of The Signal (from the members directory; contact details are never stored). */
export interface Member {
  slug: string;
  name: string;
  /** False for former members. */
  active: boolean;
  gradYear: number | null;
  /** Semester they joined, e.g. "Fall 2024". */
  signalClass: string | null;
  pennSchools: string[];
  projects: string[];
  interests: string[];
  linkedin: string | null;
  website: string | null;
  /** Username without @. */
  instagram: string | null;
  github: string | null;
  position: string | null;
  photo: ImageRef | null;
  cutout: ImageRef | null;
}

export interface Project {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  href: string;
  cover: ImageRef | null;
}

export interface Confession {
  id: number;
  body: string;
}

export interface PostCard {
  slug: string;
  title: string;
  author: string;
  summary: string;
  cover: ImageRef | null;
  publishedAt: string;
}

export interface Post extends PostCard {
  bodyMd: string;
  updatedAt: string;
}

export interface Photo {
  roll: number;
  frame: number;
  image: ImageRef;
  original: ImageRef | null;
  width: number;
  height: number;
}

export interface ApiList<T> {
  items: T[];
}
