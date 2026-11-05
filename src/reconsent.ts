/**
 * Automatic re-consent (ADR-025). The consent cookie's `data.offered` remembers every category the visitor has been
 * shown. When the page now offers a category that is not in that list (a tracker added through GTM, a new embed …),
 * the visitor is asked again — no `revision` bump needed.
 */

/** Key inside the engine cookie's custom `data` object. */
export const SEEN_KEY = 'offered';

/** Categories the visitor has been shown, or undefined for a cookie written before 0.5 (or no cookie data). */
export function readSeen(data: unknown): string[] | undefined {
  if (typeof data !== 'object' || data === null) return undefined;
  const seen = (data as Record<string, unknown>)[SEEN_KEY];
  return Array.isArray(seen) && seen.every((c) => typeof c === 'string') ? seen : undefined;
}

/** Offered categories the visitor has not been shown yet. A pre-0.5 cookie (undefined) counts as having seen all. */
export function unseenCategories(offered: readonly string[], seen: readonly string[] | undefined): string[] {
  if (!seen) return [];
  return offered.filter((c) => c !== 'necessary' && !seen.includes(c));
}

/** Union, in a stable order, so a category is never asked about twice. */
export function mergeSeen(seen: readonly string[] | undefined, offered: readonly string[]): string[] {
  return [...new Set([...(seen ?? []), ...offered])];
}
