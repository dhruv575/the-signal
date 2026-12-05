// Site-wide constants: name, origin, navigation and social links.

export const SITE = {
  name: "The Signal",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.thesign.al").replace(/\/$/, ""),
  description:
    "The Signal is a student collective at Penn making projects about failure, honesty and living deliberately: the Anti-Resume, Confessions on Locust, Penn Through My Eyes and more.",
  locale: "en_US",
} as const;

export interface NavItem {
  label: string;
  href: string;
  external?: boolean;
}

/** Projects with a page on this site, shown in the header menu. */
export const PROJECT_NAV: NavItem[] = [
  { label: "Anti-Resume", href: "/antiresume" },
  { label: "Confessions on Locust", href: "/confessions" },
  { label: "Penn Through My Eyes", href: "/throughmyeyes" },
];

export const PRIMARY_NAV: NavItem[] = [
  { label: "Projects", href: "/projects" },
  { label: "Articles", href: "/articles" },
  { label: "Team", href: "/team" },
  { label: "About", href: "/about" },
];

export const SOCIALS = [
  { label: "Instagram", href: "https://www.instagram.com/signal.penn/", icon: "instagram" },
  { label: "YouTube", href: "https://www.youtube.com/@signalsociety", icon: "youtube" },
] as const;

/** Internal paths stay in-app (next/link); anything else opens in a new tab. */
export const isExternal = (href: string) => /^https?:\/\//.test(href);
