/** Shared search matching: token-based, accent/punctuation-insensitive.
 *  "warfaze purnota", "Purnota Warfaze" and "purnota" all match the
 *  same song; plain substring matching missed multi-word queries. */
export function normalizeSearch(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function matchesSearch(query: string, ...fields: (string | undefined)[]): boolean {
  const tokens = normalizeSearch(query).split(" ").filter(Boolean);
  if (!tokens.length) return true;
  const haystack = normalizeSearch(fields.filter(Boolean).join(" "));
  return tokens.every((t) => haystack.includes(t));
}
