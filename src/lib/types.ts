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

/** Penn's four undergraduate schools, in display order. */
export const SCHOOLS = ["College", "Wharton", "Engineering", "Nursing"] as const;
export type School = (typeof SCHOOLS)[number];

/** A project as a sticker on a member card: where it links (none yet: "") and which sticker it wears. */
export interface ProjectBadge {
  slug: string;
  title: string;
  href: string;
  /** Key of BADGES in src/components/Stickers.tsx; null shows the title as a label. */
  badge: string | null;
}

/** A member of The Signal, current or alumni. Emails live only in the users table and are never in this shape. */
export interface Member {
  slug: string;
  name: string;
  /** False for former members. */
  active: boolean;
  gradYear: number | null;
  /** Semester they joined, e.g. "Fall 2024". */
  signalClass: string | null;
  pennSchools: string[];
  projects: ProjectBadge[];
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
  /** Internal path ("/antiresume"), external URL, or "" when it has no page yet. */
  href: string;
  cover: ImageRef | null;
  badge: string | null;
  /** When it ran, e.g. "Fall 2026" or "2018 to 2020"; "" when unknown. */
  period: string;
  /** What its page on this site (/projects/<slug>) shows. */
  media: ProjectMedia[];
}

/** One thing on a project's page. Image refs are R2 keys. */
export type ProjectMedia =
  | { kind: "youtube"; id: string; title: string }
  | { kind: "video"; src: ImageRef; poster: ImageRef | null; title: string }
  | { kind: "photo"; src: ImageRef; alt: string; width: number; height: number }
  | { kind: "instagram"; url: string; caption: string; image: ImageRef | null };

/** A project with a page here links to it as /projects/<slug>. */
export const projectPath = (slug: string) => `/projects/${slug}`;

export interface Confession {
  id: number;
  body: string;
}

/** A confession sent from the site, waiting for (or past) a co-director's review. */
export type SubmissionStatus = "pending" | "approved" | "rejected";
export interface Submission {
  id: number;
  body: string;
  status: SubmissionStatus;
  /** Why the filters want a closer look, e.g. "profanity". */
  flags: string[];
  createdAt: string;
  reviewedAt: string | null;
  reviewer: string | null;
}
export const CONFESSION_LIMITS = { min: 3, max: 240 } as const;

export interface PostCard {
  slug: string;
  title: string;
  subtitle: string;
  /** Display byline ("Ava Chen and Bill Chen"). */
  author: string;
  summary: string;
  cover: ImageRef | null;
  publishedAt: string;
}

/** A node of an article written in the /admin editor (ProseMirror JSON, rendered by components/PostBody). */
export interface DocNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: DocNode[];
  text?: string;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
}

export interface Post extends PostCard {
  /** Editor document; null for older posts written in Markdown (bodyMd). */
  doc: DocNode | null;
  bodyMd: string;
  authors: { slug: string; name: string }[];
  seoTitle: string | null;
  seoDescription: string | null;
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

// ---- /admin (signed-in members). Never sent to the public API. ----

export type Role = "member" | "director";

/** The signed-in user. */
export interface Viewer {
  userId: number;
  memberSlug: string;
  name: string;
  photo: ImageRef | null;
  role: Role;
  /** True until the default password is replaced (first sign-in). */
  mustReset: boolean;
  pennEmail: string;
  personalEmail: string | null;
}

/** A member as /admin edits them: the public profile plus login details (directors see everyone's). */
export interface AdminMember extends Member {
  pennEmail: string | null;
  personalEmail: string | null;
  role: Role | null;
  /** Signed in at least once and set their own password. */
  claimed: boolean;
}

/** What a member can change about themselves. */
export interface ProfileInput {
  name: string;
  gradYear: number | null;
  pennSchools: School[];
  interests: string[];
  /** Project slugs. */
  projects: string[];
  linkedin: string | null;
  website: string | null;
  instagram: string | null;
  github: string | null;
  personalEmail: string | null;
}

/** What a director can also change, or set when adding someone. */
export interface DirectorMemberInput extends ProfileInput {
  position: string;
  active: boolean;
  pennEmail: string | null;
  role: Role;
}

/** A project as /admin edits it (published = listed on /projects). */
export interface AdminProject extends Project {
  sort: number;
  published: boolean;
  members: number;
}
/** What /admin saves. Media is edited outside /admin (worker/seed), so a save never touches it. */
export type ProjectInput = Omit<AdminProject, "members" | "media">;

export type PostStatus = "draft" | "scheduled" | "published";

/** Everything the editor saves; autosaved to the post's draft until published. */
export interface PostDraft {
  title: string;
  subtitle: string;
  slug: string;
  summary: string;
  cover: ImageRef | null;
  doc: DocNode;
  seoTitle: string;
  seoDescription: string;
  /** Member slugs, in byline order. */
  authors: string[];
}

export interface AdminPostCard {
  id: number;
  title: string;
  slug: string;
  status: PostStatus;
  /** Unpublished edits on a live or scheduled post. */
  changed: boolean;
  author: string;
  publishedAt: string | null;
  updatedAt: string;
  /** The signed-in member is a byline or created it (can edit). */
  mine: boolean;
}

export interface AdminPost extends AdminPostCard {
  /** The working copy: the draft if there is one, else the live version. */
  draft: PostDraft;
  /** Markdown body of an older post that has no editor document yet; the editor converts it on open. */
  legacyMd: string | null;
}

export const POST_LIMITS = { title: 160, subtitle: 240, summary: 300, seoTitle: 70, seoDescription: 160, slug: 80 } as const;

/** What every /admin server action returns: data, or a message written for the person (and the field it is about). */
export type ActionResult<T = Record<string, never>> = { ok: true; data: T } | { ok: false; message: string; field?: string };
