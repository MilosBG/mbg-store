import defaults from "./welcome-defaults.json";

export const WELCOME_DEFAULTS = defaults;
export type WelcomeValues = typeof defaults;

// Mirror these two files in both applications. The footer and pop-up use one list.
const platforms = [
  { key: "instagram", name: "Instagram", handle: "@m.i.l.o.s.bg", hosts: ["instagram.com"] },
  { key: "youtube", name: "YouTube", handle: "@milos-bg", hosts: ["youtube.com", "youtu.be"] },
  { key: "facebook", name: "Facebook", handle: "@milos-bg", hosts: ["facebook.com", "fb.com"] },
  { key: "threads", name: "Threads", handle: "@m.i.l.o.s.bg", hosts: ["threads.com", "threads.net"] },
  { key: "dailymotion", name: "Dailymotion", handle: "@m.i.l.o.s.bg", hosts: ["dailymotion.com", "dai.ly"] },
] as const;

export const socialLink = platforms.map(({ key, ...other }) => {
  return { ...other, key, href: defaults[key] };
});

export type SocialKey = (typeof socialLink)[number]["key"];

export const WELCOME_TEXT = {
  titleEn: 200, titleFr: 200, messageEn: 700, messageFr: 700,
  promoEn: 200, promoFr: 200, ctaLabelEn: 200, ctaLabelFr: 200,
} as const;

// Empty means deliberately hidden. Missing fields are populated only when reading a legacy record.
export function socialUrl(key: SocialKey, raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const input = raw.trim();
  if (!input) return "";
  if (input.length > 2048 || !/^https:\/\//i.test(input) || /[\s\\]/.test(input)) return null;
  try {
    const url = new URL(input);
    const hosts: readonly string[] | undefined = socialLink.find((item) => item.key === key)?.hosts;
    const host = url.hostname.replace(/^www\./, "");
    if (url.protocol !== "https:" || url.port || url.username || url.password ||
        !hosts?.includes(host) || url.href.length > 2048) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function storePath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const path = raw.trim();
  if (!/^\/(?!\/)/.test(path) || /[\s\\]/.test(path) || path.length > 2048) return null;
  return path;
}

// Return just the public fields, even if a document contains additional internal data.
export function welcomeValues(doc: Record<string, unknown> | null): WelcomeValues {
  if (!doc) return { ...defaults };
  const out = { ...defaults, enabled: doc.enabled === true };
  for (const key of Object.keys(WELCOME_TEXT) as (keyof typeof WELCOME_TEXT)[]) {
    const value = doc[key];
    if (typeof value === "string") out[key] = value.trim().slice(0, WELCOME_TEXT[key]);
  }
  for (const { key, href } of socialLink) {
    out[key] = doc[key] === undefined ? href : socialUrl(key, doc[key]) ?? "";
  }
  if (typeof doc.delayMs === "number" && Number.isFinite(doc.delayMs)) {
    out.delayMs = Math.max(0, Math.min(30000, Math.round(doc.delayMs)));
  }
  out.ctaHref = storePath(doc.ctaHref) ?? defaults.ctaHref;
  out.promoCode = typeof doc.promoCode === "string" && /^[A-Z0-9_-]{1,24}$/i.test(doc.promoCode.trim())
    ? doc.promoCode.trim().toUpperCase() : "";
  return out;
}
