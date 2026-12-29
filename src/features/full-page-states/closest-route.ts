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
 * Neither is the path itself, which is known not to lead anywhere.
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
    if (distance > 0 && distance < closestDistance) {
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
 * Splits a path around what doesn't match: the segments left between those it
 * shares with the closest route at either end, or the last segment when there
 * is nothing to compare with. Always marks something: when no text is left
 * between the shared segments, the slash there is what's wrong.
 */
export function splitAtMismatch(
  path: string,
  closestHref?: string,
): AddressParts {
  const segments = path.split("/");
  let first = segments.length - 1;
  let end = segments.length;
  if (closestHref) {
    const expected = closestHref.split("/");
    let expectedEnd = expected.length;
    first = 0;
    while (first < end - 1 && segments[first] === expected[first]) first++;
    while (
      end > first &&
      expectedEnd > first &&
      segments[end - 1] === expected[expectedEnd - 1]
    ) {
      end--;
      expectedEnd--;
    }
  }
  const start = segments.slice(0, first).join("/").length + 1;
  const mismatch = segments.slice(first, end).join("/");
  if (!mismatch) {
    return {
      before: path.slice(0, start - 1),
      mismatch: "/",
      after: path.slice(start),
    };
  }
  return {
    before: path.slice(0, start),
    mismatch,
    after: path.slice(start + mismatch.length),
  };
}
