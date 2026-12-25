/** The backend's own limits (API-05); beyond them it answers 400. */
const MAX_SEARCH_LENGTH = 200;
const MAX_PAGE = 1_000_000;

/**
 * No searchable text is longer than the limit or holds a control character,
 * so such a search has no match. The backend rejects NUL and strips U+001C to
 * U+001F as whitespace, which would turn "no match" into "all".
 */
export function cannotMatch(search: string): boolean {
  return (
    search.length > MAX_SEARCH_LENGTH ||
    [...search].some((character) => character < " ")
  );
}

export function boundPage(page: number): number {
  return Math.min(Math.max(1, page), MAX_PAGE);
}
