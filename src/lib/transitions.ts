// View transition names and navigation types (styles/transitions.css). A card and the page it opens share a
// name, so the browser morphs one into the other: the sheet is picked up off the desk and laid out as the page.
// Types tag the direction: "paper-in" opens something, "paper-out" puts it back.

/** Navigation types for <Link transitionTypes>. */
export const PAPER_IN = ["paper-in"];
export const PAPER_OUT = ["paper-out"];

const key = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** An Anti-Resume card and the portrait on that person's page. */
export const personSheet = (slug: string) => `person-${key(slug)}`;
/** A project card and the title of its page on this site (matched by title, which both sides show). */
export const projectSheet = (title: string) => `project-${key(title)}`;
/** An article row and the article's sheet. */
export const postSheet = (slug: string) => `post-${key(slug)}`;

/** enter/exit maps for a page body: settle in when opened, drop away when left; nothing for other updates. */
export const PAGE_MOTION = {
  enter: { "paper-in": "sheet-in", "paper-out": "sheet-back", default: "none" },
  exit: { "paper-in": "sheet-away", "paper-out": "sheet-away", default: "none" },
  default: "none",
} as const;
