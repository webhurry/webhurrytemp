const RECENT_KEY = "webhurry_recent_tools";
const MAX_RECENT = 6;

export function getRecentToolSlugs(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string").slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

export function recordRecentToolSlug(slug: string): void {
  if (typeof window === "undefined") return;
  try {
    const current = getRecentToolSlugs().filter((item) => item !== slug);
    const updated = [slug, ...current].slice(0, MAX_RECENT);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota/privacy-mode errors
  }
}
