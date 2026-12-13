export interface PaginatedResult<TItem> {
  readonly records: readonly TItem[];
  readonly total: number;
  /** The page actually served, clamped to the last valid page. */
  readonly page: number;
}

/**
 * Slices one page out of an already filtered and sorted result set. A
 * requested page past the end is clamped to the last valid page (page 1 for
 * an empty set), so callers can redirect to `page` when it differs from the
 * one they asked for.
 */
export function paginate<TItem>(
  items: readonly TItem[],
  requestedPage: number,
  pageSize: number,
): PaginatedResult<TItem> {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(Math.max(1, requestedPage), pageCount);
  const start = (page - 1) * pageSize;
  return {
    records: items.slice(start, start + pageSize),
    total: items.length,
    page,
  };
}
