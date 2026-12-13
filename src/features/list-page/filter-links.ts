// Relative `.ts` specifiers (not the `@/` alias) keep this module runnable
// under Node's built-in test runner, which doesn't read tsconfig paths.
import { buildListHref, emptyFilterValues } from "./query-state.ts";
import type {
  ActiveFilterPill,
  FilterValues,
  ListQueryConfig,
  ListTab,
  ParsedListQuery,
} from "./types.ts";

export interface FilterLinks {
  /** One removable pill per active filter value, in config key order. */
  readonly pills: readonly ActiveFilterPill[];
  /** Clears every filter but keeps search, sort, and view. */
  readonly clearFiltersHref: string;
  /** Clears filters and search; used by the filtered empty state. */
  readonly resetAllHref: string;
  /** True when any filter or a search term narrows the result set. */
  readonly isFiltered: boolean;
}

interface BuildFilterLinksOptions<
  TSortKey extends string,
  TFilterKey extends string,
> {
  readonly path: string;
  readonly query: ParsedListQuery<TSortKey, TFilterKey>;
  readonly config: ListQueryConfig<TSortKey, TFilterKey>;
  /** Feature-owned: turns a stored filter value into its display label. */
  readonly resolveLabel: (key: TFilterKey, value: string) => string;
  /**
   * Filter keys presented elsewhere (for example as tabs). They get no pill,
   * survive "clear filters" and "reset all", and don't count as filtering.
   */
  readonly pinnedKeys?: readonly TFilterKey[];
}

/**
 * Builds the server-rendered links around a result set: active-filter pills
 * and the "clear filters" / "reset all" targets. Every link returns to page
 * 1, since removing a filter changes which records exist on each page.
 */
export function buildFilterLinks<
  TSortKey extends string,
  TFilterKey extends string,
>({
  path,
  query,
  config,
  resolveLabel,
  pinnedKeys = [],
}: BuildFilterLinksOptions<TSortKey, TFilterKey>): FilterLinks {
  const pills: ActiveFilterPill[] = [];
  for (const key of config.filterKeys) {
    if (pinnedKeys.includes(key)) continue;
    for (const value of query.filters[key]) {
      pills.push({
        key: `${key}:${value}`,
        label: resolveLabel(key, value),
        href: buildListHref(
          path,
          {
            ...query,
            filters: {
              ...query.filters,
              [key]: query.filters[key].filter((entry) => entry !== value),
            },
            page: 1,
          },
          config,
        ),
      });
    }
  }

  const noFilters: Record<TFilterKey, readonly string[]> = {
    ...emptyFilterValues(config.filterKeys),
  };
  for (const key of pinnedKeys) {
    noFilters[key] = query.filters[key];
  }

  return {
    pills,
    clearFiltersHref: buildListHref(
      path,
      { ...query, filters: noFilters, page: 1 },
      config,
    ),
    resetAllHref: buildListHref(
      path,
      { ...query, search: "", filters: noFilters, page: 1 },
      config,
    ),
    isFiltered: pills.length > 0 || query.search.length > 0,
  };
}

interface BuildTabLinksOptions<
  TSortKey extends string,
  TFilterKey extends string,
> {
  readonly path: string;
  readonly query: ParsedListQuery<TSortKey, TFilterKey>;
  readonly config: ListQueryConfig<TSortKey, TFilterKey>;
  /** A single-value filter key; each allowed value becomes one tab. */
  readonly filterKey: TFilterKey;
  readonly allLabel: string;
  readonly resolveLabel: (value: string) => string;
}

/**
 * Presents one single-value filter as tabs: an "all" tab that clears it,
 * then one tab per allowed value in config order. Switching tabs keeps
 * search, other filters, sort, and view, and returns to page 1.
 */
export function buildTabLinks<
  TSortKey extends string,
  TFilterKey extends string,
>({
  path,
  query,
  config,
  filterKey,
  allLabel,
  resolveLabel,
}: BuildTabLinksOptions<TSortKey, TFilterKey>): readonly ListTab[] {
  const current = query.filters[filterKey][0];

  function tab(value: string | undefined, label: string): ListTab {
    const filters: FilterValues<TFilterKey> = {
      ...query.filters,
      [filterKey]: value === undefined ? [] : [value],
    };
    return {
      key: value ?? "all",
      label,
      href: buildListHref(path, { ...query, filters, page: 1 }, config),
      isCurrent: current === value,
    };
  }

  return [
    tab(undefined, allLabel),
    ...config.filterValues[filterKey].map((value) =>
      tab(value, resolveLabel(value)),
    ),
  ];
}
