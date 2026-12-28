import type {
  FilterValues,
  ListQueryConfig,
  ParsedListQuery,
  ViewMode,
} from "@/features/list-page/types";

/** Longest search the API accepts; longer text from a URL is cut to it. */
export const MAX_SEARCH_LENGTH = 200;

/** Builds a `{ [key]: value }` record from a list of keys and a mapper. */
function mapFilterKeys<TFilterKey extends string, TValue>(
  filterKeys: readonly TFilterKey[],
  mapper: (key: TFilterKey) => TValue,
): Record<TFilterKey, TValue> {
  const result = {} as Record<TFilterKey, TValue>;
  for (const key of filterKeys) {
    result[key] = mapper(key);
  }
  return result;
}

/**
 * Single parsing boundary for list-page URL state. Accepts anything
 * URLSearchParams-shaped so the same parser serves both the server
 * `searchParams` prop (via {@link toSearchParams}) and the client
 * `useSearchParams()` hook.
 */
export function parseListQuery<
  TSortKey extends string,
  TFilterKey extends string,
>(
  searchParams: URLSearchParams,
  config: ListQueryConfig<TSortKey, TFilterKey>,
): ParsedListQuery<TSortKey, TFilterKey> {
  // PostgreSQL text can't hold NUL, so the API rejects a search containing it.
  const search = (searchParams.get("search") ?? "")
    .replaceAll("\0", "")
    .trim()
    .slice(0, MAX_SEARCH_LENGTH)
    .trimEnd();

  const sortParam = searchParams.get("sort");
  const sort = (config.sortValues as readonly string[]).includes(
    sortParam ?? "",
  )
    ? (sortParam as TSortKey)
    : config.defaultSort;

  // Accept either explicit view so a non-default view always round-trips,
  // whichever mode a feature picks as its default.
  const viewParam = searchParams.get("view");
  const view: ViewMode =
    viewParam === "list" || viewParam === "grid"
      ? viewParam
      : config.defaultView;

  const pageParam = searchParams.get("page") ?? "";
  const pageNumber = /^\d+$/.test(pageParam) ? Number(pageParam) : 1;
  const page = Number.isFinite(pageNumber) && pageNumber > 1 ? pageNumber : 1;

  const filters = mapFilterKeys(config.filterKeys, (key) => {
    const allowed = config.filterValues[key];
    const values = [...new Set(searchParams.getAll(key))].filter((value) =>
      allowed.includes(value),
    );
    return config.singleValueFilterKeys?.includes(key)
      ? values.slice(0, 1)
      : values;
  });

  return { search, filters, sort, view, page };
}

export function buildListQueryString<
  TSortKey extends string,
  TFilterKey extends string,
>(
  query: ParsedListQuery<TSortKey, TFilterKey>,
  config: ListQueryConfig<TSortKey, TFilterKey>,
): string {
  const params = new URLSearchParams();

  if (query.search) {
    params.set("search", query.search);
  }

  for (const key of config.filterKeys) {
    for (const value of query.filters[key]) {
      params.append(key, value);
    }
  }

  if (query.sort !== config.defaultSort) {
    params.set("sort", query.sort);
  }
  if (query.view !== config.defaultView) {
    params.set("view", query.view);
  }
  if (query.page > 1) {
    params.set("page", String(query.page));
  }

  const queryString = params.toString();
  return queryString ? `?${queryString}` : "";
}

/** Joins a route path with the canonical query string for `query`. */
export function buildListHref<
  TSortKey extends string,
  TFilterKey extends string,
>(
  path: string,
  query: ParsedListQuery<TSortKey, TFilterKey>,
  config: ListQueryConfig<TSortKey, TFilterKey>,
): string {
  return `${path}${buildListQueryString(query, config)}`;
}

/** Normalizes a Next.js server `searchParams` object into `URLSearchParams`. */
export function toSearchParams(
  raw: Record<string, string | string[] | undefined>,
): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const entry of value) params.append(key, entry);
    } else {
      params.append(key, value);
    }
  }
  return params;
}

export function emptyFilterValues<TFilterKey extends string>(
  filterKeys: readonly TFilterKey[],
): FilterValues<TFilterKey> {
  return mapFilterKeys(filterKeys, () => []);
}
