// Relative `.ts` specifiers (not the `@/` alias) keep this module runnable
// under Node's built-in test runner, which doesn't read tsconfig paths.
import { buildListHref, emptyFilterValues } from "./query-state.ts";
import type {
  ActiveFilterPill,
  ListQueryConfig,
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
}: BuildFilterLinksOptions<TSortKey, TFilterKey>): FilterLinks {
  const pills: ActiveFilterPill[] = [];
  for (const key of config.filterKeys) {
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

  const noFilters = emptyFilterValues(config.filterKeys);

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
