// Embeds in articles: a pasted link becomes { provider, id, url }, and the iframe src is always rebuilt from the
// parsed id for an allowlisted host (never taken from stored data). Pure: used by the editor and the renderer.

export type EmbedProvider = "youtube" | "vimeo" | "spotify" | "soundcloud" | "apple" | "x" | "instagram" | "tiktok";

export interface Embed {
  provider: EmbedProvider;
  /** Provider-specific id: a video id, "track/<id>", a status id, a post code... */
  id: string;
  /** The link as pasted (shown as a fallback link and used by SoundCloud's player). */
  url: string;
}

export const EMBED_LABELS: Record<EmbedProvider, string> = {
  youtube: "YouTube",
  vimeo: "Vimeo",
  spotify: "Spotify",
  soundcloud: "SoundCloud",
  apple: "Apple Music",
  x: "X",
  instagram: "Instagram",
  tiktok: "TikTok",
};

const ID = /^[\w-]{1,120}$/;

/** Parse a pasted link into an embed, or null when it is not a supported provider. */
export function parseEmbed(input: string): Embed | null {
  let u: URL;
  try {
    u = new URL(input.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.replace(/^(www\.|m\.|music\.|mobile\.)/, "");
  const parts = u.pathname.split("/").filter(Boolean);
  const url = u.toString();
  const ok = (provider: EmbedProvider, id: string | undefined | null): Embed | null =>
    id && id.split("/").every((p) => ID.test(p)) ? { provider, id, url } : null;

  switch (host) {
    case "youtube.com":
    case "youtube-nocookie.com":
      if (parts[0] === "watch") return ok("youtube", u.searchParams.get("v"));
      if (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") return ok("youtube", parts[1]);
      return null;
    case "youtu.be":
      return ok("youtube", parts[0]);
    case "vimeo.com":
      return ok(
        "vimeo",
        parts.find((p) => /^\d+$/.test(p)),
      );
    case "player.vimeo.com":
      return parts[0] === "video" ? ok("vimeo", parts[1]) : null;
    case "open.spotify.com": {
      const i = parts[0]?.startsWith("intl-") ? 1 : 0;
      const kind = parts[i];
      return kind && ["track", "album", "playlist", "episode", "show", "artist"].includes(kind) ? ok("spotify", `${kind}/${parts[i + 1] ?? ""}`) : null;
    }
    case "soundcloud.com":
      return parts.length >= 2 ? ok("soundcloud", parts.slice(0, 3).join("/")) : null;
    case "apple.com":
    case "embed.music.apple.com":
      // music.apple.com/us/album/name/123?i=456
      return u.hostname.includes("music.apple.com") && parts.length >= 3
        ? ok("apple", parts.join("/") + (u.searchParams.get("i") ? `/i-${u.searchParams.get("i")}` : ""))
        : null;
    case "twitter.com":
    case "x.com": {
      const s = parts.indexOf("status");
      return s > 0 && /^\d+$/.test(parts[s + 1] ?? "") ? ok("x", parts[s + 1]) : null;
    }
    case "instagram.com":
      return parts[0] === "p" || parts[0] === "reel" || parts[0] === "tv" ? ok("instagram", `${parts[0]}/${parts[1] ?? ""}`) : null;
    case "tiktok.com": {
      const v = parts.indexOf("video");
      return v >= 0 && /^\d+$/.test(parts[v + 1] ?? "") ? ok("tiktok", parts[v + 1]) : null;
    }
    default:
      return null;
  }
}

export interface EmbedFrame {
  src: string;
  /** Aspect ratio class for video, or a fixed height in px for players and posts. */
  aspect: "video" | "vertical" | null;
  height: number | null;
  title: string;
}

/** The iframe for an embed, rebuilt from its provider and id. Null if the stored data does not validate. */
export function embedSrc(provider: string, id: string, _url?: string): EmbedFrame | null {
  if (!(provider in EMBED_LABELS) || !id.split("/").every((p) => ID.test(p))) return null;
  switch (provider as EmbedProvider) {
    case "youtube":
      return { src: `https://www.youtube-nocookie.com/embed/${id}`, aspect: "video", height: null, title: "YouTube video" };
    case "vimeo":
      return { src: `https://player.vimeo.com/video/${id}?dnt=1`, aspect: "video", height: null, title: "Vimeo video" };
    case "spotify": {
      const kind = id.split("/")[0];
      return { src: `https://open.spotify.com/embed/${id}`, aspect: null, height: kind === "track" || kind === "episode" ? 152 : 352, title: "Spotify player" };
    }
    case "soundcloud": {
      // The player takes the page link; only a soundcloud.com link rebuilt from the parsed path is passed.
      const page = `https://soundcloud.com/${id}`;
      return {
        src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(page)}&visual=false&show_comments=false`,
        aspect: null,
        height: 166,
        title: "SoundCloud player",
      };
    }
    case "apple": {
      const [path, song] = id.split("/i-");
      return { src: `https://embed.music.apple.com/${path}${song ? `?i=${song}` : ""}`, aspect: null, height: song ? 175 : 450, title: "Apple Music player" };
    }
    case "x":
      return { src: `https://platform.twitter.com/embed/Tweet.html?id=${id}&dnt=true`, aspect: null, height: 560, title: "Post on X" };
    case "instagram":
      return { src: `https://www.instagram.com/${id}/embed/`, aspect: null, height: 640, title: "Instagram post" };
    case "tiktok":
      return { src: `https://www.tiktok.com/embed/v2/${id}`, aspect: "vertical", height: null, title: "TikTok video" };
    default:
      return null;
  }
}
