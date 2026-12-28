const MAX_DISTANCE = 2;

/** Levenshtein distance: single-character inserts, deletes and replacements. */
function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    previous = current;
  }
  return previous[b.length];
}

/**
 * The route a mistyped path most likely meant, or null when none is close.
 * The overview is never a match: every two-letter path is that close to "/".
 */
export function findClosestRoute<TRoute extends { readonly href: string }>(
  path: string,
  routes: readonly TRoute[],
): TRoute | null {
  let closest: TRoute | null = null;
  let closestDistance = MAX_DISTANCE + 1;
  for (const route of routes) {
    if (route.href === "/") continue;
    const distance = editDistance(path, route.href);
    if (distance < closestDistance) {
      closest = route;
      closestDistance = distance;
    }
  }
  return closest;
}

export interface AddressParts {
  readonly before: string;
  readonly mismatch: string;
  readonly after: string;
}

/**
 * Splits a path around what doesn't match: the segments that differ from the
 * closest route, or the last segment when there is nothing to compare with.
 */
export function splitAtMismatch(
  path: string,
  closestHref?: string,
): AddressParts {
  const segments = path.split("/");
  const expected = closestHref?.split("/") ?? [];
  let first = segments.length - 1;
  let last = first;
  if (expected.length === segments.length) {
    const differs = (segment: string, index: number) =>
      segment !== expected[index];
    first = segments.findIndex(differs);
    last = segments.findLastIndex(differs);
  }
  const start = segments.slice(0, first).join("/").length + 1;
  const mismatch = segments.slice(first, last + 1).join("/");
  return {
    before: path.slice(0, start),
    mismatch,
    after: path.slice(start + mismatch.length),
  };
}
