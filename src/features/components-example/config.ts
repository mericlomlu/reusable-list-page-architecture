// Relative `.ts` specifiers and no `.tsx` import keep this module, and the
// query service that needs it, runnable under Node's test runner (CODE-04).
import type { ListQueryConfig } from "../list-page/types.ts";
import type {
  ComponentCategory,
  ComponentFilterKey,
  ComponentFramework,
  ComponentSortKey,
  ComponentStatus,
} from "./types.ts";

export const COMPONENT_PAGE_SIZE = 8;

/**
 * Filter/sort values, kept separate from their display labels: labels are
 * locale-dependent and resolved at render time via the "componentsExample"
 * message namespace, while these value lists stay stable for query-string
 * matching and `ListQueryConfig`.
 */
export const CATEGORY_VALUES: readonly ComponentCategory[] = [
  "forms",
  "navigation",
  "feedback",
  "data-display",
  "overlays",
];

export const FRAMEWORK_VALUES: readonly ComponentFramework[] = [
  "react",
  "vue",
  "svelte",
  "angular",
];

export const STATUS_VALUES: readonly ComponentStatus[] = [
  "stable",
  "beta",
  "deprecated",
];

export const SORT_VALUES: readonly ComponentSortKey[] = [
  "updated",
  "name",
  "status",
];

export const COMPONENT_LIST_QUERY_CONFIG: ListQueryConfig<
  ComponentSortKey,
  ComponentFilterKey
> = {
  defaultSort: "updated",
  sortValues: SORT_VALUES,
  defaultView: "list",
  filterKeys: ["category", "framework", "status"],
  filterValues: {
    category: CATEGORY_VALUES,
    framework: FRAMEWORK_VALUES,
    status: STATUS_VALUES,
  },
  singleValueFilterKeys: ["category", "status"],
  pageSize: COMPONENT_PAGE_SIZE,
};
